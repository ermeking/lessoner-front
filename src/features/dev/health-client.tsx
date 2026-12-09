"use client";

import { useHealthCheck } from "@/gen/hooks";
import { isApiError } from "@/lib/api/errors";

// Dev-only check of the API client in the browser (WEB-02). Not product UI.
export function HealthClient() {
  const { data, error, isPending } = useHealthCheck();
  if (isPending) return <p>browser: loading…</p>;
  if (error) return <p>browser: error {isApiError(error) ? error.code : String(error)}</p>;
  return <p data-testid="health-client">browser: {JSON.stringify(data)}</p>;
}
