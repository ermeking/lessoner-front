"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { authMeQueryKey, useAuthVerifyEmail } from "@/gen/hooks";
import { Link } from "@/i18n/navigation";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import { FormError, FormNotice } from "./auth-card";

/** A button, not an automatic request: mail scanners open links and would use the token up. */
export function VerifyEmail({ token }: { token: string }) {
  const t = useTranslations("auth");
  const errorMessage = useApiErrorMessage();
  const queryClient = useQueryClient();
  const verify = useAuthVerifyEmail({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: authMeQueryKey() }),
    },
  });

  if (verify.isSuccess) {
    return (
      <div className="space-y-4">
        <FormNotice>{t("verifyDone")}</FormNotice>
        <Button asChild className="min-h-11 w-full text-base">
          <Link href="/dashboard">{t("toDashboard")}</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {verify.isError && <FormError>{errorMessage(verify.error)}</FormError>}
      <Button
        disabled={verify.isPending}
        onClick={() => verify.mutate({ body: { token } })}
        className="min-h-11 w-full text-base"
      >
        {t("verifySubmit")}
      </Button>
    </div>
  );
}
