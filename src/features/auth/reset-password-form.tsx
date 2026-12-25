"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { useAuthResetPassword } from "@/gen/hooks";
import type { ResetPasswordDto } from "@/gen/types";
import { resetPasswordDtoSchema } from "@/gen/zod";
import { Link } from "@/i18n/navigation";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import { applyServerErrors, FormField } from "@/shared/ui/form-field";
import { FormError, FormNotice } from "./auth-card";

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("auth");
  const errorMessage = useApiErrorMessage();
  const reset = useAuthResetPassword();
  const form = useForm<ResetPasswordDto>({
    resolver: zodResolver(resetPasswordDtoSchema),
    defaultValues: { token, password: "" },
  });

  const submit = form.handleSubmit(async (body) => {
    try {
      await reset.mutateAsync({ body });
    } catch (error) {
      if (!applyServerErrors(form, error)) {
        form.setError("root", { message: errorMessage(error) });
      }
    }
  });

  if (reset.isSuccess) {
    return (
      <div className="space-y-4">
        <FormNotice>{t("resetDone")}</FormNotice>
        <Button asChild className="min-h-11 w-full text-base">
          <Link href="/login">{t("loginSubmit")}</Link>
        </Button>
      </div>
    );
  }

  const rootError = form.formState.errors.root?.message;
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {rootError && <FormError>{rootError}</FormError>}
      <FormField
        form={form}
        name="password"
        label={t("newPassword")}
        hint={t("passwordHint")}
        min={8}
        max={128}
        type="password"
        autoComplete="new-password"
      />
      <Button
        type="submit"
        disabled={reset.isPending}
        className="min-h-11 w-full text-base"
      >
        {t("resetSubmit")}
      </Button>
    </form>
  );
}
