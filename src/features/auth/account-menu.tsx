"use client";

import {
  LayoutDashboard,
  LogOut,
  Settings,
  UserRound,
  Wrench,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useAuthLogout } from "@/gen/hooks";
import { Link } from "@/i18n/navigation";
import { isApiError } from "@/lib/api/errors";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useMe, useSignedOut } from "./use-me";

/** «Log in» for a guest, the menu for a user. */
export function AccountMenu() {
  const t = useTranslations("nav");
  const me = useMe();
  const errorMessage = useApiErrorMessage();
  const signedOut = useSignedOut();
  const logout = useAuthLogout({
    mutation: {
      onSuccess: () => signedOut(),
      onError: (error) => {
        // The session is already gone: the same result.
        if (isApiError(error) && error.status === 401) signedOut();
        else toast.error(errorMessage(error));
      },
    },
  });

  if (me === undefined) return <div className="ml-1 size-11" aria-hidden />;
  if (me === null) {
    return (
      <Button
        asChild
        size="sm"
        className="bg-foreground text-background hover:bg-foreground/85 ml-1 min-h-11 sm:px-4"
      >
        <Link href="/login">{t("login")}</Link>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          className="ml-1 size-11 rounded-full"
          aria-label={t("accountMenu", { name: me.name })}
        >
          <UserRound className="size-5" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <p className="text-muted-foreground max-w-60 truncate px-3 py-2 text-sm">
          {me.name}
        </p>
        <DropdownMenuItem asChild>
          <Link href="/dashboard">
            <LayoutDashboard aria-hidden />
            {t("dashboard")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <Settings aria-hidden />
            {t("profile")}
          </Link>
        </DropdownMenuItem>
        {me.role !== "STUDENT" && (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <Wrench aria-hidden />
              {t("admin")}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          disabled={logout.isPending}
          onSelect={() => logout.mutate(undefined)}
        >
          <LogOut aria-hidden />
          {t("logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
