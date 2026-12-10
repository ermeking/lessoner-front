import { Link } from "@/i18n/navigation";
import type { TrackSummaryDto } from "@/gen/types";
import { TrackIcon } from "./track-icon";
import { TranslationPending } from "./translation-pending";

export function TrackCard({ track }: { track: TrackSummaryDto }) {
  return (
    <Link
      href={`/tracks/${track.slug}`}
      className="border-border bg-card text-card-foreground hover:bg-muted focus-visible:ring-ring/50 flex min-h-11 flex-col gap-3 rounded-xl border p-5 transition-colors focus-visible:ring-3 focus-visible:outline-none"
    >
      <span className="bg-secondary text-secondary-foreground flex size-10 items-center justify-center rounded-lg">
        <TrackIcon name={track.icon} className="size-5" />
      </span>
      <h3 className="text-lg font-semibold text-balance">{track.title}</h3>
      <p className="text-muted-foreground line-clamp-3 text-sm">
        {track.description}
      </p>
      {track.isFallback && <TranslationPending variant="badge" />}
    </Link>
  );
}
