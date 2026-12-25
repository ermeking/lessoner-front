import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { FreeCourses } from "@/features/dashboard/free-courses";
import { requireUser } from "@/features/auth/server";
import type { AppLocale } from "@/i18n/routing";

type Props = {
  params: Promise<{ locale: AppLocale }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  return { title: t("title") };
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const me = await requireUser(locale, "/dashboard");
  const t = await getTranslations("dashboard");
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 md:py-12">
      <h1 className="text-3xl font-semibold tracking-tight break-words">
        {t("greeting", { name: me.name })}
      </h1>
      <DashboardPage suggestions={<FreeCourses locale={locale} />} />
    </div>
  );
}
