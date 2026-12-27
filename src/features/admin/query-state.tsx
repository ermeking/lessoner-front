"use client";

import type { QueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";

/** Loading and error states of an admin screen; `children` gets the loaded data. */
export function QueryState<T>({
  query,
  children,
}: {
  query: {
    data: T | undefined;
    error: unknown;
    refetch: () => Promise<unknown>;
  };
  children: (data: T) => ReactNode;
}) {
  const t = useTranslations("common");
  const errorMessage = useApiErrorMessage();
  if (query.data !== undefined) return children(query.data);
  if (query.error) {
    return (
      <div role="alert" className="space-y-3">
        <p>{errorMessage(query.error)}</p>
        <Button className="min-h-11 px-4" onClick={() => void query.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-3" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="bg-muted h-16 animate-pulse rounded-lg" />
      ))}
    </div>
  );
}

/** The screens of the admin panel show the same content from different sides: refresh them all. */
export function invalidateAdmin(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      const [first] = queryKey as [{ url?: string }?];
      return first?.url?.startsWith("/api/v1/admin/") ?? false;
    },
  });
}
