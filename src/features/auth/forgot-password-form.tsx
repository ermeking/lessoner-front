"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { useAuthForgotPassword } from "@/gen/hooks";
import type { ForgotPasswordDto } from "@/gen/types";
import { forgotPasswordDtoSchema } from "@/gen/zod";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import { applyServerErrors, FormField } from "@/shared/ui/form-field";
import { FormError, FormNotice } from "./auth-card";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const errorMessage = useApiErrorMessage();
  const forgot = useAuthForgotPassword();
  const form = useForm<ForgotPasswordDto>({
    resolver: zodResolver(forgotPasswordDtoSchema),
    defaultValues: { email: "" },
  });

  const submit = form.handleSubmit(async (body) => {
    try {
      await forgot.mutateAsync({ body });
    } catch (error) {
      if (!applyServerErrors(form, error)) {
        form.setError("root", { message: errorMessage(error) });
      }
    }
  });

  // The same answer for any address: the site does not tell who is registered.
  if (forgot.isSuccess) return <FormNotice>{t("forgotSent")}</FormNotice>;

  const rootError = form.formState.errors.root?.message;
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-muted-foreground">{t("forgotText")}</p>
      {rootError && <FormError>{rootError}</FormError>}
      <FormField
        form={form}
        name="email"
        label={t("email")}
        type="email"
        autoComplete="email"
      />
      <Button
        type="submit"
        disabled={forgot.isPending}
        className="min-h-11 w-full text-base"
      >
        {t("forgotSubmit")}
      </Button>
    </form>
  );
}
