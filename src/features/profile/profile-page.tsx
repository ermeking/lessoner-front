"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormError } from "@/features/auth/auth-card";
import { useMe, useSignedOut } from "@/features/auth/use-me";
import {
  authMeQueryKey,
  useAuthLogoutAll,
  useAuthSendVerifyEmail,
  useUsersChangePassword,
  useUsersDeleteMe,
  useUsersUpdateMe,
} from "@/gen/hooks";
import type { MeResponseDto } from "@/gen/types";
import { changePasswordDtoSchema } from "@/gen/zod";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, type AppLocale } from "@/i18n/routing";
import { isApiError } from "@/lib/api/errors";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { applyServerErrors, FormField } from "@/shared/ui/form-field";
import { fieldClass } from "@/shared/ui/input";

/** `initialMe` comes from the server, so the page has no loading state. */
export function ProfilePage({ initialMe }: { initialMe: MeResponseDto }) {
  const t = useTranslations("profile");
  const me = useMe() ?? initialMe;

  return (
    <div className="mx-auto max-w-xl space-y-10 px-4 py-8 md:py-12">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground break-words">{me.email}</p>
      </header>
      {!me.emailVerified && <VerifyEmailBanner />}
      <Section title={t("personal")}>
        <NameForm name={me.name} />
        <LanguageField />
      </Section>
      <Section title={me.hasPassword ? t("password") : t("passwordSet")}>
        {/* The set of fields depends on it, so the form starts over when it changes. */}
        <PasswordForm
          key={String(me.hasPassword)}
          hasPassword={me.hasPassword}
        />
      </Section>
      <Section title={t("sessions")}>
        <LogoutAll />
      </Section>
      {/* The API refuses an administrator: the site could lose the only one. */}
      {me.role !== "ADMIN" && (
        <Section title={t("deleteTitle")}>
          <DeleteAccount
            key={String(me.hasPassword)}
            hasPassword={me.hasPassword}
          />
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function useSaveMe() {
  const queryClient = useQueryClient();
  return useUsersUpdateMe({
    mutation: {
      onSuccess: (me) => queryClient.setQueryData(authMeQueryKey(), me),
    },
  });
}

function VerifyEmailBanner() {
  const t = useTranslations("profile");
  const errorMessage = useApiErrorMessage();
  const send = useAuthSendVerifyEmail({
    mutation: { onError: (error) => toast.error(errorMessage(error)) },
  });
  return (
    <div className="border-border bg-muted space-y-3 rounded-lg border p-4">
      <p>{send.isSuccess ? t("verifySent") : t("verifyText")}</p>
      {!send.isSuccess && (
        <Button
          variant="outline"
          className="min-h-11 px-4"
          disabled={send.isPending}
          onClick={() => send.mutate(undefined)}
        >
          {t("verifySend")}
        </Button>
      )}
    </div>
  );
}

const nameSchema = z.object({ name: z.string().trim().min(1).max(100) });

function NameForm({ name }: { name: string }) {
  const t = useTranslations("profile");
  const errorMessage = useApiErrorMessage();
  const save = useSaveMe();
  const form = useForm({
    resolver: zodResolver(nameSchema),
    values: { name },
  });
  const submit = form.handleSubmit(async (body) => {
    try {
      await save.mutateAsync({ body });
      toast.success(t("saved"));
    } catch (error) {
      if (!applyServerErrors(form, error)) toast.error(errorMessage(error));
    }
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <FormField
        form={form}
        name="name"
        label={t("name")}
        max={100}
        autoComplete="name"
      />
      <Button
        type="submit"
        disabled={save.isPending || !form.formState.isDirty}
        className="min-h-11 px-4"
      >
        {t("save")}
      </Button>
    </form>
  );
}

function LanguageField() {
  const t = useTranslations("profile");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const errorMessage = useApiErrorMessage();
  const save = useSaveMe();

  async function change(next: AppLocale) {
    try {
      await save.mutateAsync({ body: { locale: next } });
      router.replace(pathname, { locale: next });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium">{t("language")}</span>
      <select
        className={fieldClass}
        value={locale}
        disabled={save.isPending}
        onChange={(event) => void change(event.target.value as AppLocale)}
      >
        {locales.map((item) => (
          <option key={item} value={item}>
            {t(`languages.${item}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const t = useTranslations("profile");
  const ta = useTranslations("auth");
  const errorMessage = useApiErrorMessage();
  const queryClient = useQueryClient();
  const change = useUsersChangePassword();
  const form = useForm({
    resolver: zodResolver(
      hasPassword
        ? changePasswordDtoSchema.extend({
            currentPassword: z.string().min(1).max(128),
          })
        : changePasswordDtoSchema,
    ),
    defaultValues: hasPassword
      ? { currentPassword: "", newPassword: "" }
      : { newPassword: "" },
  });
  const submit = form.handleSubmit(async (body) => {
    try {
      await change.mutateAsync({ body });
      form.reset();
      toast.success(t("passwordChanged"));
      await queryClient.invalidateQueries({ queryKey: authMeQueryKey() });
    } catch (error) {
      if (!applyServerErrors(form, error)) {
        const wrong = isApiError(error) && error.code === "INVALID_CREDENTIALS";
        form.setError("root", {
          message: wrong ? t("currentPasswordWrong") : errorMessage(error),
        });
      }
    }
  });
  const rootError = form.formState.errors.root?.message;
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {rootError && <FormError>{rootError}</FormError>}
      {hasPassword && (
        <FormField
          form={form}
          name="currentPassword"
          label={t("currentPassword")}
          type="password"
          autoComplete="current-password"
        />
      )}
      <FormField
        form={form}
        name="newPassword"
        label={ta("newPassword")}
        hint={ta("passwordHint")}
        min={8}
        max={128}
        type="password"
        autoComplete="new-password"
      />
      <Button
        type="submit"
        disabled={change.isPending}
        className="min-h-11 px-4"
      >
        {t("passwordSubmit")}
      </Button>
    </form>
  );
}

function LogoutAll() {
  const t = useTranslations("profile");
  const te = useTranslations("exercise");
  const errorMessage = useApiErrorMessage();
  const signedOut = useSignedOut();
  const logoutAll = useAuthLogoutAll({
    mutation: {
      onSuccess: () => signedOut("/login"),
      onError: (error) => toast.error(errorMessage(error)),
    },
  });
  return (
    <ConfirmDialog
      trigger={
        <Button
          variant="outline"
          className="min-h-11 px-4"
          disabled={logoutAll.isPending}
        >
          {t("logoutAll")}
        </Button>
      }
      title={t("logoutAllTitle")}
      description={t("logoutAllText")}
      confirmLabel={t("logoutAllConfirm")}
      cancelLabel={te("cancel")}
      onConfirm={() => logoutAll.mutate(undefined)}
    />
  );
}

function DeleteAccount({ hasPassword }: { hasPassword: boolean }) {
  const t = useTranslations("profile");
  const te = useTranslations("exercise");
  const errorMessage = useApiErrorMessage();
  const signedOut = useSignedOut();
  const [asking, setAsking] = useState(false);
  const remove = useUsersDeleteMe();
  const form = useForm({
    resolver: zodResolver(
      z.object({
        currentPassword: z
          .string()
          .min(hasPassword ? 1 : 0)
          .max(128),
      }),
    ),
    defaultValues: { currentPassword: "" },
  });
  const confirm = form.handleSubmit(async ({ currentPassword }) => {
    try {
      await remove.mutateAsync({
        body: hasPassword ? { currentPassword } : {},
      });
      toast.success(t("deleted"));
      signedOut("/");
    } catch (error) {
      if (!applyServerErrors(form, error)) {
        const wrong = isApiError(error) && error.code === "INVALID_CREDENTIALS";
        form.setError("root", {
          message: wrong ? t("currentPasswordWrong") : errorMessage(error),
        });
      }
    }
  });
  const rootError = form.formState.errors.root?.message;
  return (
    <form
      onSubmit={form.handleSubmit(() => setAsking(true))}
      noValidate
      className="space-y-4"
    >
      <p className="text-muted-foreground">{t("deleteText")}</p>
      {rootError && <FormError>{rootError}</FormError>}
      {hasPassword && (
        <FormField
          form={form}
          name="currentPassword"
          label={t("currentPassword")}
          type="password"
          autoComplete="current-password"
        />
      )}
      <Button
        type="submit"
        variant="destructive"
        disabled={remove.isPending}
        className="min-h-11 px-4"
      >
        {t("deleteSubmit")}
      </Button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t("deleteConfirmTitle")}
        description={t("deleteText")}
        confirmLabel={t("deleteConfirm")}
        cancelLabel={te("cancel")}
        onConfirm={() => void confirm()}
      />
    </form>
  );
}
