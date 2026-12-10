import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { STATIC_PAGES, isStaticPage } from "@/features/static-pages/pages";
import { getStaticPage } from "@/features/static-pages/server";
import { StaticPage } from "@/features/static-pages/static-page";
import { buildAlternates } from "@/shared/lib/seo";

// The four pages come from files and need no API, so they are built once per language.
// Any other first segment is a 404 through `notFound()`. `dynamicParams = false` would do the
// same, but Next logs a NoFallbackError stack for every unknown URL in production.

export function generateStaticParams() {
  return STATIC_PAGES.map((page) => ({ page }));
}

type Props = { params: Promise<{ locale: AppLocale; page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, page } = await params;
  if (!isStaticPage(page)) return {};
  const t = await getTranslations({ locale, namespace: "pages" });
  return {
    title: t(`${page}.title`),
    description: t(`${page}.description`),
    alternates: buildAlternates(`/${page}`, locale),
  };
}

export default async function Page({ params }: Props) {
  const { locale, page } = await params;
  if (!isStaticPage(page)) notFound();
  setRequestLocale(locale);
  const content = await getStaticPage(locale, page);
  if (!content) notFound();
  return <StaticPage slug={page} page={content} />;
}
