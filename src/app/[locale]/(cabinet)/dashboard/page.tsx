import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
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

// The content (continue, my courses) comes with WEB-10.
export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const me = await requireUser(locale, "/dashboard");
  const t = await getTranslations("dashboard");
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <h1 className="text-3xl font-semibold tracking-tight break-words">
        {t("greeting", { name: me.name })}
      </h1>
    </div>
  );
}
