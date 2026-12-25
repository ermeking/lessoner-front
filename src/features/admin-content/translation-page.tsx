"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useAdminContentGetTranslation,
  useAdminContentGetTree,
  useAdminContentSetTranslationStatus,
  useAdminContentUpsertTranslation,
} from "@/gen/hooks";
import type {
  AdminTranslationResponseDto,
  LocaleKey,
  TranslationStatusKey,
  UpsertTranslationDto,
} from "@/gen/types";
import { upsertTranslationDtoSchema } from "@/gen/zod";
import { invalidateAdmin, QueryState } from "@/features/admin/query-state";
import { useUnsavedWarning } from "@/features/admin/use-unsaved-warning";
import { Link } from "@/i18n/navigation";
import { isApiError } from "@/lib/api/errors";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  applyServerErrors,
  FieldErrorText,
  FormField,
} from "@/shared/ui/form-field";
import {
  type Entity,
  findNode,
  LANGUAGES,
  translationHref,
  TRANSLATION_FIELDS,
  type TreeNode,
} from "./entities";
import { NodePath } from "./entity-page";
import { MarkdownPreview } from "./markdown-preview";
import { StatusBadge } from "./status-badges";

const CodeEditor = dynamic(
  () => import("@/shared/ui/code-editor").then((m) => m.CodeEditor),
  {
    ssr: false,
    loading: () => <div className="bg-muted h-40 animate-pulse rounded-lg" />,
  },
);

type Props = { entity: Entity; id: string; locale: LocaleKey };
type MarkdownField = "description" | "body" | "statement";

/** `null`: there is no translation in this language yet. */
function useTranslation({ entity, id, locale }: Props, enabled = true) {
  const query = useAdminContentGetTranslation(
    { path: { entity, id, locale } },
    { query: { enabled } },
  );
  const missing = isApiError(query.error) && query.error.status === 404;
  return { ...query, data: missing ? null : query.data };
}

export function TranslationPage(props: Props) {
  const { entity, id, locale } = props;
  const isOriginal = locale === "ru";
  const tree = useAdminContentGetTree();
  const translation = useTranslation(props);
  const original = useTranslation({ entity, id, locale: "ru" }, !isOriginal);

  return (
    <QueryState query={tree}>
      {(data) => {
        const node = findNode(data, entity, id);
        if (!node) return <NotFoundText />;
        return (
          <QueryState query={translation}>
            {(saved) => (
              <div className="space-y-6">
                <Header node={node} locale={locale} />
                <div
                  className={cn("grid gap-8", !isOriginal && "xl:grid-cols-2")}
                >
                  {!isOriginal && (
                    <QueryState query={original}>
                      {(ru) => <Original entity={entity} translation={ru} />}
                    </QueryState>
                  )}
                  <Editor key={locale} {...props} node={node} saved={saved} />
                </div>
              </div>
            )}
          </QueryState>
        );
      }}
    </QueryState>
  );
}

function NotFoundText() {
  return <p>{useTranslations("admin.content")("gone")}</p>;
}

function Header({ node, locale }: { node: TreeNode; locale: LocaleKey }) {
  const t = useTranslations("admin");
  return (
    <header className="space-y-2">
      <NodePath node={{ ...node, path: [...node.path, node] }} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          {node.title ?? node.slug}
        </h1>
        <StatusBadge status={node.translations[locale]} />
      </div>
      <nav aria-label={t("translation.languages")} className="flex gap-1">
        {LANGUAGES.map((item) => (
          <Link
            key={item}
            href={translationHref(node, item)}
            aria-current={item === locale ? "page" : undefined}
            className={cn(
              "flex min-h-11 min-w-11 items-center justify-center rounded-md px-3 text-sm font-medium uppercase",
              item === locale ? "bg-secondary" : "hover:bg-muted",
            )}
          >
            {item}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function Original({
  entity,
  translation,
}: {
  entity: Entity;
  translation: AdminTranslationResponseDto | null;
}) {
  const t = useTranslations("admin");
  return (
    <section
      aria-label={t("translation.original")}
      className="border-border min-w-0 space-y-4 rounded-lg border p-4"
    >
      <h2 className="text-muted-foreground text-sm font-medium">
        {t("translation.original")}
      </h2>
      {translation === null ? (
        <p>{t("translation.noOriginal")}</p>
      ) : (
        <>
          <p className="text-xl font-semibold">{translation.title}</p>
          {TRANSLATION_FIELDS[entity].map((field) =>
            field === "hints" ? (
              translation.hints?.map((hint, index) => (
                <Labeled
                  key={index}
                  label={t("fields.hint", { number: index + 1 })}
                >
                  <MarkdownPreview source={hint} />
                </Labeled>
              ))
            ) : (
              <Labeled key={field} label={t(`fields.${field}`)}>
                <MarkdownPreview source={translation[field] ?? ""} />
              </Labeled>
            ),
          )}
        </>
      )}
    </section>
  );
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <h3 className="text-muted-foreground text-sm">{label}</h3>
      {children}
    </div>
  );
}

function toValues(
  entity: Entity,
  saved: AdminTranslationResponseDto | null,
): UpsertTranslationDto {
  const values: UpsertTranslationDto = { title: saved?.title ?? "" };
  for (const field of TRANSLATION_FIELDS[entity]) {
    if (field === "hints") values.hints = saved?.hints ?? ["", "", ""];
    else values[field] = saved?.[field] ?? "";
  }
  return values;
}

function Editor({
  entity,
  id,
  locale,
  saved,
  node,
}: Props & { saved: AdminTranslationResponseDto | null; node: TreeNode }) {
  const t = useTranslations("admin");
  const errorMessage = useApiErrorMessage();
  const queryClient = useQueryClient();
  const upsert = useAdminContentUpsertTranslation();
  const form = useForm<UpsertTranslationDto>({
    resolver: zodResolver(upsertTranslationDtoSchema),
    defaultValues: toValues(entity, saved),
  });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedWarning(isDirty, t("unsaved"));

  const submit = form.handleSubmit(async (body) => {
    try {
      await upsert.mutateAsync({ path: { entity, id, locale }, body });
      form.reset(form.getValues());
      toast.success(t("saved"));
      await invalidateAdmin(queryClient);
    } catch (error) {
      if (!applyServerErrors(form, error)) toast.error(errorMessage(error));
    }
  });

  return (
    <form
      onSubmit={submit}
      noValidate
      className="min-w-0 space-y-5"
      aria-label={t("translation.editor")}
    >
      <FormField
        form={form}
        name="title"
        label={t("fields.title")}
        max={200}
        lang={locale}
      />
      {TRANSLATION_FIELDS[entity].map((field) => {
        if (field === "shortDescription")
          return (
            <FormField
              key={field}
              form={form}
              name={field}
              label={t(`fields.${field}`)}
              max={500}
              lang={locale}
            />
          );
        if (field === "hints")
          return [0, 1, 2].map((index) => (
            <MarkdownInput
              key={`hint-${index}`}
              form={form}
              name={`hints.${index}` as `hints.${number}`}
              label={t("fields.hint", { number: index + 1 })}
              max={5_000}
            />
          ));
        return (
          <MarkdownInput
            key={field}
            form={form}
            name={field}
            label={t(`fields.${field}`)}
            max={field === "body" ? 50_000 : 20_000}
          />
        );
      })}
      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-4">
        <Button
          type="submit"
          disabled={isSubmitting || !isDirty}
          className="min-h-11 px-5"
        >
          {t("save")}
        </Button>
        {saved && (
          <StatusActions
            path={{ entity, id, locale }}
            status={saved.status}
            title={node.title ?? node.slug}
            disabled={isDirty || isSubmitting}
          />
        )}
        {saved && isDirty && (
          <p className="text-muted-foreground text-sm">
            {t("translation.saveFirst")}
          </p>
        )}
      </div>
    </form>
  );
}

/** Text on the left tab, the result on the right one. */
function MarkdownInput({
  form,
  name,
  label,
  max,
}: {
  form: UseFormReturn<UpsertTranslationDto>;
  name: MarkdownField | `hints.${number}`;
  label: string;
  max: number;
}) {
  const t = useTranslations("admin.translation");
  const [preview, setPreview] = useState(false);
  const value = form.getValues(name) ?? "";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{label}</p>
        <Button
          type="button"
          variant="ghost"
          className="min-h-9 px-2 text-sm"
          aria-pressed={preview}
          onClick={() => setPreview((shown) => !shown)}
        >
          {preview ? t("edit") : t("preview")}
        </Button>
      </div>
      {preview ? (
        <div className="border-border rounded-lg border p-4">
          <MarkdownPreview source={value} />
        </div>
      ) : (
        <CodeEditor
          language="markdown"
          initialCode={value}
          label={label}
          onChange={(text) =>
            form.setValue(name, text, {
              shouldDirty: true,
              shouldValidate: form.formState.isSubmitted,
            })
          }
        />
      )}
      <FieldErrorText
        error={form.getFieldState(name, form.formState).error}
        value={value}
        max={max}
      />
    </div>
  );
}

const NEXT_STATUS = {
  DRAFT: "REVIEW",
  REVIEW: "PUBLISHED",
  PUBLISHED: "DRAFT",
} as const satisfies Record<TranslationStatusKey, TranslationStatusKey>;

/** The one allowed step (docs/DOMAIN-SHARED.md, section 3); the API refuses anything else. */
function StatusActions({
  path,
  status,
  title,
  disabled,
}: {
  path: Props;
  status: TranslationStatusKey;
  title: string;
  disabled: boolean;
}) {
  const t = useTranslations("admin");
  const te = useTranslations("exercise");
  const errorMessage = useApiErrorMessage();
  const queryClient = useQueryClient();
  const next = NEXT_STATUS[status];
  const change = useAdminContentSetTranslationStatus({
    mutation: {
      onSuccess: () => {
        toast.success(t(`translation.done.${next}`));
        return invalidateAdmin(queryClient);
      },
      onError: (error) => {
        toast.error(errorMessage(error));
        // Somebody else has changed the status: show the current one.
        void invalidateAdmin(queryClient);
      },
    },
  });
  const run = () => change.mutate({ path, body: { status: next } });
  const button = (
    <Button
      type="button"
      variant={status === "PUBLISHED" ? "destructive" : "outline"}
      className="min-h-11 px-4"
      disabled={disabled || change.isPending}
      onClick={status === "PUBLISHED" ? undefined : run}
    >
      {t(`translation.to.${next}`)}
    </Button>
  );
  if (status !== "PUBLISHED") return button;
  return (
    <ConfirmDialog
      trigger={button}
      title={t("translation.unpublishTitle", {
        title,
        language: path.locale.toUpperCase(),
      })}
      description={t(
        path.locale === "ru"
          ? "translation.unpublishTextRu"
          : "translation.unpublishText",
      )}
      confirmLabel={t("translation.to.DRAFT")}
      cancelLabel={te("cancel")}
      onConfirm={run}
    />
  );
}
