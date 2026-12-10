import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getTrackServer } from "@/features/catalog/server";
import { TrackPage } from "@/features/catalog/track-page";
import { buildAlternates } from "@/shared/lib/seo";

// Rendered per request (the build has no API to prerender from); the API answer itself is cached
// for 60 s by `publicFetch` in features/catalog/server.ts.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: AppLocale; track: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, track } = await params;
  const data = await getTrackServer(track, locale);
  if (!data) return {};
  return {
    title: data.title,
    description: data.description,
    alternates: buildAlternates(`/tracks/${track}`, locale),
  };
}

export default async function Page({ params }: Props) {
  const { locale, track } = await params;
  setRequestLocale(locale);
  const data = await getTrackServer(track, locale);
  if (!data) notFound();
  return <TrackPage track={data} />;
}
