"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { invalidateAdmin } from "@/features/admin/query-state";
import { useUnsavedWarning } from "@/features/admin/use-unsaved-warning";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import {
  applyServerErrors,
  FieldErrorText,
  FormField,
} from "@/shared/ui/form-field";
import type { RuntimeKey } from "@/gen/types";
import { fieldClass } from "@/shared/ui/input";
import type { Entity } from "./entities";
import { ENTITY_API, type Values } from "./entity-api";
import { ExerciseCodeFields, SaveAnywayDialog } from "./exercise-code-fields";
import { useSolutionCheck } from "./use-solution-check";

type Field =
  | { name: "slug"; type: "slug" }
  | { name: "icon" | "coverUrl"; type: "text" }
  /** An empty number means null, or 0 where the API needs a number. */
  | {
      name: "position" | "price" | "minutes" | "timeLimitSec";
      type: "number";
      empty: null | 0 | undefined;
    }
  | { name: "isPublished" | "isPreview" | "isInterview"; type: "checkbox" }
  | { name: "level" | "access" | "runtime"; type: "select"; options: string[] };

const SLUG: Field = { name: "slug", type: "slug" };

const FIELDS: Record<Entity, Field[]> = {
  tracks: [
    SLUG,
    { name: "icon", type: "text" },
    { name: "position", type: "number", empty: undefined },
    { name: "isPublished", type: "checkbox" },
  ],
  courses: [
    SLUG,
    { name: "level", type: "select", options: ["JUNIOR", "MIDDLE", "SENIOR"] },
    { name: "access", type: "select", options: ["FREE", "PAID"] },
    { name: "price", type: "number", empty: 0 },
    { name: "coverUrl", type: "text" },
    { name: "isPublished", type: "checkbox" },
  ],
  modules: [SLUG],
  lessons: [
    SLUG,
    { name: "minutes", type: "number", empty: null },
    { name: "isPreview", type: "checkbox" },
  ],
  exercises: [
    SLUG,
    { name: "runtime", type: "select", options: ["JS", "SQL", "PYTHON", "TEXT"] },
    { name: "timeLimitSec", type: "number", empty: null },
    { name: "isInterview", type: "checkbox" },
  ],
};

const CODE = ["runtime", "starterCode", "solution", "tests"];

const EMPTY: Record<Entity, Values> = {
  tracks: { slug: "", icon: null, position: undefined, isPublished: false },
  courses: {
    slug: "",
    level: "JUNIOR",
    access: "FREE",
    price: 0,
    coverUrl: null,
    isPublished: false,
  },
  modules: { slug: "" },
  lessons: { slug: "", minutes: null, isPreview: false },
  exercises: {
    slug: "",
    runtime: "JS",
    timeLimitSec: null,
    isInterview: false,
    starterCode: "",
    solution: "",
    tests: "",
  },
};

/** Creates an element (`id` is absent, `parent` is `{ courseId }` and so on) or edits it. */
export function EntityForm({
  entity,
  id,
  saved,
  parent,
  onCreated,
}: {
  entity: Entity;
  id?: string;
  saved?: Values;
  parent?: Record<string, string>;
  onCreated?: (id: string) => void;
}) {
  const t = useTranslations("admin");
  const errorMessage = useApiErrorMessage();
  const queryClient = useQueryClient();
  const api = ENTITY_API[entity];
  const create = useMutation(api.create());
  const update = useMutation(api.update());
  const check = useSolutionCheck();
  const [pendingSave, setPendingSave] = useState<Values | null>(null);

  // Only the fields of the form: the API refuses the others, such as `createdAt`.
  const names = Object.keys(EMPTY[entity]);
  const values = saved
    ? Object.fromEntries(names.map((name) => [name, saved[name]]))
    : { ...EMPTY[entity], ...parent };
  const form = useForm<Values, unknown, Values>({
    resolver: zodResolver(
      (id ? api.updateSchema : api.createSchema) as ZodType<Values, Values>,
    ),
    defaultValues: values,
  });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedWarning(isDirty && !create.isSuccess, t("unsaved"));

  async function save(body: Values) {
    try {
      if (id) {
        await update.mutateAsync({ path: { id }, body });
        form.reset(form.getValues());
        toast.success(t("saved"));
      } else {
        const created = await create.mutateAsync({ body });
        toast.success(t("created"));
        onCreated?.(created.id);
      }
      await invalidateAdmin(queryClient);
    } catch (error) {
      if (!applyServerErrors(form, error)) toast.error(errorMessage(error));
    }
  }

  const submit = form.handleSubmit(async (body) => {
    const codeChanged =
      entity === "exercises" &&
      (!id || CODE.some((name) => form.getFieldState(name).isDirty));
    if (codeChanged) {
      const passed = await check.run(
        String(form.getValues("solution")),
        String(form.getValues("tests")),
        form.getValues("runtime") as RuntimeKey,
      );
      // A broken exercise is saved only on purpose.
      if (!passed) return setPendingSave(body);
    }
    await save(body);
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS[entity].map((field) => (
          <EntityField key={field.name} form={form} field={field} />
        ))}
      </div>
      {entity === "exercises" && (
        <ExerciseCodeFields form={form} check={check} />
      )}
      <Button
        type="submit"
        disabled={isSubmitting || (Boolean(id) && !isDirty)}
        className="min-h-11 px-5"
      >
        {id ? t("save") : t("create")}
      </Button>
      <SaveAnywayDialog
        open={pendingSave !== null}
        onOpenChange={(open) => !open && setPendingSave(null)}
        onConfirm={() => pendingSave && void save(pendingSave)}
      />
    </form>
  );
}

function EntityField({
  form,
  field,
}: {
  form: UseFormReturn<Values, unknown, Values>;
  field: Field;
}) {
  const t = useTranslations("admin.fields");
  const label = t(field.name);

  switch (field.type) {
    case "slug":
      return (
        <FormField
          form={form}
          name="slug"
          label={label}
          hint={t("slugHint")}
          format="slug"
          max={80}
          spellCheck={false}
          autoCapitalize="off"
        />
      );
    case "checkbox":
      return (
        <label className="flex min-h-11 items-center gap-3 self-end">
          <input
            type="checkbox"
            className="accent-primary size-5"
            {...form.register(field.name)}
          />
          {label}
        </label>
      );
    case "select":
      return (
        <label className="space-y-1.5">
          <span className="block text-sm font-medium">{label}</span>
          <select className={fieldClass} {...form.register(field.name)}>
            {field.options.map((option) => (
              <option key={option} value={option}>
                {t(`${field.name}Options.${option}` as "levelOptions.JUNIOR")}
              </option>
            ))}
          </select>
        </label>
      );
    default:
      return (
        <Controller
          control={form.control}
          name={field.name}
          render={({ field: input, fieldState }) => (
            <label className="space-y-1.5">
              <span className="block text-sm font-medium">{label}</span>
              <input
                className={fieldClass}
                type={field.type}
                inputMode={field.type === "number" ? "numeric" : undefined}
                aria-invalid={fieldState.invalid}
                ref={input.ref}
                name={input.name}
                onBlur={input.onBlur}
                value={
                  input.value === null || input.value === undefined
                    ? ""
                    : String(input.value)
                }
                onChange={(event) => {
                  const text = event.target.value;
                  if (field.type === "number")
                    input.onChange(text === "" ? field.empty : Number(text));
                  else input.onChange(text === "" ? null : text);
                }}
              />
              <FieldErrorText
                error={fieldState.error}
                value={input.value}
                max={500}
              />
            </label>
          )}
        />
      );
  }
}
