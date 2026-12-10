import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getTracksServer } from "@/features/catalog/server";
import { TracksPage } from "@/features/catalog/tracks-page";
import { buildAlternates } from "@/shared/lib/seo";

// Rendered per request (the build has no API to prerender from); the API answer itself is cached
// for 60 s by `publicFetch` in features/catalog/server.ts.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: AppLocale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });
  return {
    title: t("catalogTitle"),
    description: t("catalogDescription"),
    alternates: buildAlternates("/tracks", locale),
  };
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tracks = await getTracksServer(locale);
  return <TracksPage tracks={tracks} />;
}
