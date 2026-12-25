"use client";

import {
  ChartColumn,
  ClipboardCheck,
  Flag,
  FolderTree,
  House,
  Users,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/shared/lib/utils";

const ITEMS = [
  { href: "/admin", key: "overview", icon: House },
  { href: "/admin/content", key: "content", icon: FolderTree },
  { href: "/admin/review", key: "review", icon: ClipboardCheck },
  { href: "/admin/reports", key: "reports", icon: Flag },
  { href: "/admin/stats", key: "stats", icon: ChartColumn },
  { href: "/admin/users", key: "users", icon: Users, adminOnly: true },
] as const;

/** A column on wide screens, a scrollable row on tablets and phones. */
export function AdminNav({ isAdmin }: { isAdmin: boolean }) {
  const t = useTranslations("admin.nav");
  const pathname = usePathname();
  return (
    <nav
      aria-label={t("label")}
      className="overflow-x-auto lg:w-52 lg:shrink-0"
    >
      <ul className="flex gap-1 lg:sticky lg:top-4 lg:flex-col">
        {ITEMS.filter((item) => isAdmin || !("adminOnly" in item)).map(
          ({ href, key, icon: Icon }) => {
            const current =
              pathname === href ||
              (href !== "/admin" && pathname.startsWith(`${href}/`));
            return (
              <li key={key}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "hover:bg-muted flex min-h-11 items-center gap-2 rounded-md px-3 text-sm whitespace-nowrap",
                    current && "bg-secondary font-medium",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {t(key)}
                </Link>
              </li>
            );
          },
        )}
      </ul>
    </nav>
  );
}
