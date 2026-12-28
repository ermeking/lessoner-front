import { getTranslations } from "next-intl/server";
import type { TrackSummaryDto } from "@/gen/types";
import { TrackCard } from "./track-card";

export async function TracksPage({ tracks }: { tracks: TrackSummaryDto[] }) {
  const t = await getTranslations("catalog");
  const tn = await getTranslations("nav");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
      <p className="caption mb-3">{tn("catalog")}</p>
      <h1 className="font-heading mb-8 text-4xl leading-tight font-extrabold tracking-tight text-balance md:text-6xl">
        {t("tracksTitle")}
      </h1>
      {tracks.length === 0 ? (
        <p className="text-muted-foreground">{t("tracksEmpty")}</p>
      ) : (
        <ul className="divide-border border-line divide-y border-y">
          {tracks.map((track, index) => (
            <li key={track.slug}>
              <TrackCard track={track} index={index} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
