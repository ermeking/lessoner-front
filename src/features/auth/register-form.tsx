"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { useAuthRegister } from "@/gen/hooks";
import type { RegisterDto } from "@/gen/types";
import { registerDtoSchema } from "@/gen/zod";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import { applyServerErrors, FormField } from "@/shared/ui/form-field";
import { FormError } from "./auth-card";
import { GoogleButton } from "./google-button";
import { authHref } from "./next-path";
import { useSignedIn } from "./use-me";

export function RegisterForm({ next }: { next: string }) {
  const t = useTranslations("auth");
  const locale = useLocale() as AppLocale;
  const errorMessage = useApiErrorMessage();
  const signedIn = useSignedIn();
  const register = useAuthRegister();
  const form = useForm<RegisterDto>({
    resolver: zodResolver(registerDtoSchema),
    defaultValues: { name: "", email: "", password: "", locale },
  });

  const submit = form.handleSubmit(async (body) => {
    try {
      signedIn(await register.mutateAsync({ body }), next);
    } catch (error) {
      if (!applyServerErrors(form, error)) {
        form.setError("root", { message: errorMessage(error) });
      }
    }
  });

  const rootError = form.formState.errors.root?.message;
  return (
    <div className="space-y-6">
      <form onSubmit={submit} noValidate className="space-y-4">
        {rootError && <FormError>{rootError}</FormError>}
        <FormField
          form={form}
          name="name"
          label={t("name")}
          max={100}
          autoComplete="name"
        />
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
          hint={t("passwordHint")}
          min={8}
          max={128}
          type="password"
          autoComplete="new-password"
        />
        <Button
          type="submit"
          disabled={register.isPending || register.isSuccess}
          className="min-h-11 w-full text-base"
        >
          {t("registerSubmit")}
        </Button>
        <p className="text-muted-foreground text-sm">
          {t.rich("agreement", {
            terms: (chunks) => (
              <Link
                href="/terms"
                prefetch={false}
                className="underline underline-offset-4"
              >
                {chunks}
              </Link>
            ),
            privacy: (chunks) => (
              <Link
                href="/privacy"
                prefetch={false}
                className="underline underline-offset-4"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>
      </form>
      <GoogleButton next={next} />
      <Link
        href={authHref("/login", next)}
        className="flex min-h-11 items-center text-sm underline underline-offset-4"
      >
        {t("toLogin")}
      </Link>
    </div>
  );
}
