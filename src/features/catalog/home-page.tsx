import { BookOpenText, ChartNoAxesColumn, SquareCode } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { TrackSummaryDto } from "@/gen/types";
import { Button } from "@/shared/ui/button";
import { TrackCard } from "./track-card";

export async function HomePage({ tracks }: { tracks: TrackSummaryDto[] }) {
  const t = await getTranslations("home");
  const tc = await getTranslations("catalog");

  const steps = [
    { key: "Read", Icon: BookOpenText },
    { key: "Practice", Icon: SquareCode },
    { key: "Progress", Icon: ChartNoAxesColumn },
  ] as const;

  return (
    <>
      <section className="border-border bg-muted/40 border-b">
        <div className="mx-auto max-w-5xl px-4 py-14 md:py-24">
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance md:text-5xl">
            {t("heroTitle")}
          </h1>
          <p className="text-muted-foreground mt-4 max-w-2xl text-lg text-balance">
            {t("heroSubtitle")}
          </p>
          <Button asChild size="lg" className="mt-8 min-h-11 px-6 text-base">
            <Link href="/tracks">{t("startFree")}</Link>
          </Button>
        </div>
      </section>

      <section
        className="mx-auto max-w-5xl px-4 py-12 md:py-16"
        aria-labelledby="home-tracks"
      >
        <h2
          id="home-tracks"
          className="mb-6 text-2xl font-semibold tracking-tight"
        >
          {t("tracksTitle")}
        </h2>
        {tracks.length === 0 ? (
          <p className="text-muted-foreground">{tc("tracksEmpty")}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tracks.map((track) => (
              <TrackCard key={track.slug} track={track} />
            ))}
          </div>
        )}
      </section>

      <section
        className="border-border bg-muted/40 border-y"
        aria-labelledby="home-how"
      >
        <div className="mx-auto max-w-5xl px-4 py-12 md:py-16">
          <h2
            id="home-how"
            className="mb-8 text-2xl font-semibold tracking-tight"
          >
            {t("howTitle")}
          </h2>
          <ol className="grid gap-6 md:grid-cols-3">
            {steps.map(({ key, Icon }) => (
              <li key={key} className="space-y-2">
                <span className="bg-background text-foreground ring-border flex size-10 items-center justify-center rounded-lg ring-1">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="text-lg font-semibold">
                  {t(`step${key}Title`)}
                </h3>
                <p className="text-muted-foreground">{t(`step${key}Text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        className="mx-auto max-w-5xl px-4 py-12 md:py-16"
        aria-labelledby="home-pricing"
      >
        <h2
          id="home-pricing"
          className="mb-3 text-2xl font-semibold tracking-tight"
        >
          {t("pricingTitle")}
        </h2>
        <p className="text-muted-foreground max-w-2xl text-lg">
          {t("pricingText")}
        </p>
      </section>
    </>
  );
}
