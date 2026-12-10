import { getTranslations } from "next-intl/server";
import type { TrackSummaryDto } from "@/gen/types";
import { TrackCard } from "./track-card";

export async function TracksPage({ tracks }: { tracks: TrackSummaryDto[] }) {
  const t = await getTranslations("catalog");

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight text-balance md:text-4xl">
        {t("tracksTitle")}
      </h1>
      {tracks.length === 0 ? (
        <p className="text-muted-foreground">{t("tracksEmpty")}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tracks.map((track) => (
            <TrackCard key={track.slug} track={track} />
          ))}
        </div>
      )}
    </div>
  );
}
