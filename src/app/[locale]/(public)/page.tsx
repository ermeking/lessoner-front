import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getTracksServer } from "@/features/catalog/server";
import { HomePage } from "@/features/catalog/home-page";
import { buildAlternates } from "@/shared/lib/seo";

// Rendered per request (the build has no API to prerender from); the API answer itself is cached
// for 60 s by `publicFetch` in features/catalog/server.ts.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: AppLocale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: buildAlternates("/", locale) };
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tracks = await getTracksServer(locale);
  return <HomePage tracks={tracks} />;
}
