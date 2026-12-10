"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/shared/ui/button";

// Errors thrown on the server arrive here without their `code` (Next hides the details in
// production), so the screen is always the generic INTERNAL_ERROR text.
export default function PublicError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const t = useTranslations();

  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold text-balance">
        {t("errors.INTERNAL_ERROR")}
      </h1>
      <Button className="min-h-11 px-5 text-base" onClick={reset}>
        {t("common.retry")}
      </Button>
    </div>
  );
}
