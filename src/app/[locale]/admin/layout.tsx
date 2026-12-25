import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { AdminNav } from "@/features/admin/admin-nav";
import { requireStaff } from "@/features/auth/server";
import type { AppLocale } from "@/i18n/routing";

export const metadata: Metadata = { robots: { index: false, follow: false } };

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function AdminLayout({ children, params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const me = await requireStaff(locale as AppLocale);
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row lg:gap-10">
      <AdminNav isAdmin={me.role === "ADMIN"} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
