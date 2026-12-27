"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { useAuthLogin } from "@/gen/hooks";
import type { LoginDto } from "@/gen/types";
import { loginDtoSchema } from "@/gen/zod";
import { Link } from "@/i18n/navigation";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import { applyServerErrors, FormField } from "@/shared/ui/form-field";
import { FormError } from "./auth-card";
import { GoogleButton } from "./google-button";
import { authHref } from "./next-path";
import { useSignedIn } from "./use-me";

export function LoginForm({
  next,
  initialError,
}: {
  next: string;
  /** From `?error=`: the way back from Google. */
  initialError?: string;
}) {
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  const errorMessage = useApiErrorMessage();
  const signedIn = useSignedIn();
  const login = useAuthLogin();
  const form = useForm<LoginDto>({
    resolver: zodResolver(loginDtoSchema),
    defaultValues: { email: "", password: "" },
  });

  const submit = form.handleSubmit(async (body) => {
    try {
      signedIn(await login.mutateAsync({ body }), next);
    } catch (error) {
      if (!applyServerErrors(form, error)) {
        form.setError("root", { message: errorMessage(error) });
      }
    }
  });

  const rootError = form.formState.errors.root?.message;
  const googleError =
    initialError && !form.formState.isSubmitted
      ? te.has(initialError)
        ? te(initialError)
        : te("INTERNAL_ERROR")
      : null;

  return (
    <div className="space-y-6">
      <form onSubmit={submit} noValidate className="space-y-4">
        {(rootError ?? googleError) && (
          <FormError>{rootError ?? googleError}</FormError>
        )}
        <FormField
          form={form}
          name="email"
          label={t("email")}
          type="email"
          autoComplete="email"
        />
        <FormField
          form={form}
          name="password"
          label={t("password")}
          type="password"
          autoComplete="current-password"
        />
        <Button
          type="submit"
          // Stays blocked until the next page opens.
          disabled={login.isPending || login.isSuccess}
          className="min-h-11 w-full text-base"
        >
          {t("loginSubmit")}
        </Button>
      </form>
      <GoogleButton next={next} />
      <div className="flex flex-col text-sm">
        <Link
          href="/forgot-password"
          className="flex min-h-11 items-center underline underline-offset-4"
        >
          {t("forgotLink")}
        </Link>
        <Link
          href={authHref("/register", next)}
          className="flex min-h-11 items-center underline underline-offset-4"
        >
          {t("toRegister")}
        </Link>
      </div>
    </div>
  );
}
