"use client";

import { useQueryClient } from "@tanstack/react-query";
import { authMeQueryKey, useAuthMe } from "@/gen/hooks";
import type { MeResponseDto } from "@/gen/types";
import { useRouter } from "@/i18n/navigation";

/** The current user: `undefined` while loading, `null` for a guest. */
export function useMe(): MeResponseDto | null | undefined {
  const { data, isError } = useAuthMe({ query: { staleTime: 5 * 60_000 } });
  return isError ? null : data;
}

/** After signing in: remember the user and go on. */
export function useSignedIn() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return (me: MeResponseDto, next: string) => {
    // Everything loaded as a guest, or as somebody else, is wrong now.
    queryClient.clear();
    queryClient.setQueryData(authMeQueryKey(), me);
    router.replace(next);
    router.refresh();
  };
}

/** After the session is gone: forget everything about the user. */
export function useSignedOut() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return (href: "/" | "/login" = "/") => {
    router.replace(href);
    router.refresh();
    queryClient.clear();
    // Active queries do not notice `clear()`: the header asks who we are again.
    void queryClient.refetchQueries({ queryKey: authMeQueryKey() });
  };
}
