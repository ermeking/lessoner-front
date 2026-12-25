import type { ReactNode } from "react";
import { requireAdmin } from "@/features/auth/server";
import type { AppLocale } from "@/i18n/routing";

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

/** A reviewer does not manage users (docs/DOMAIN-SHARED.md, section 4). */
export default async function UsersLayout({ children, params }: Props) {
  const { locale } = await params;
  await requireAdmin(locale as AppLocale);
  return children;
}
