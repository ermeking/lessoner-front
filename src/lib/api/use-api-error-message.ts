"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { isApiError } from "./errors";

/** The translated text of an error code; an unknown code or a network failure gives the general text. */
export function useApiErrorMessage(): (error: unknown) => string {
  const t = useTranslations("errors");
  return useCallback(
    (error) =>
      isApiError(error) && t.has(error.code)
        ? t(error.code)
        : t("INTERNAL_ERROR"),
    [t],
  );
}
