import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { TrackSummaryDto } from "@/gen/types";
import { TranslationPending } from "./translation-pending";

/** A track as a numbered row of the catalog. */
export function TrackCard({
  track,
  index,
}: {
  track: TrackSummaryDto;
  index: number;
}) {
  return (
    <Link
      href={`/tracks/${track.slug}`}
      className="group hover:bg-muted focus-visible:ring-ring/50 grid min-h-11 gap-x-8 gap-y-2 py-6 focus-visible:ring-3 focus-visible:outline-none md:grid-cols-12 md:px-2"
    >
      <span className="caption md:col-span-1 md:pt-2">
        {String(index + 1).padStart(2, "0")}
      </span>
      <h3 className="font-heading text-2xl leading-tight font-bold text-balance md:col-span-4 md:text-3xl">
        {track.title}
      </h3>
      <span className="flex flex-col items-start gap-2 md:col-span-6">
        <span className="text-muted-foreground">{track.description}</span>
        {track.isFallback && <TranslationPending variant="badge" />}
      </span>
      <ArrowRight
        className="text-muted-foreground group-hover:text-foreground hidden size-5 justify-self-end md:col-span-1 md:mt-2 md:block"
        aria-hidden
      />
    </Link>
  );
}
