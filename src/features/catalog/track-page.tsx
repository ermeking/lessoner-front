import { getTranslations } from "next-intl/server";
import type { LevelKey, TrackDetailDto } from "@/gen/types";
import { CourseCard } from "./course-card";
import { TrackIcon } from "./track-icon";
import { TranslationPending } from "./translation-pending";

const LEVEL_ORDER: LevelKey[] = ["JUNIOR", "MIDDLE", "SENIOR"];

export async function TrackPage({ track }: { track: TrackDetailDto }) {
  const t = await getTranslations("catalog");
  const levels = LEVEL_ORDER.map((level) => ({
    level,
    courses: track.courses.filter((course) => course.level === level),
  })).filter((group) => group.courses.length > 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <header className="max-w-3xl space-y-3">
        <span className="bg-secondary text-secondary-foreground flex size-12 items-center justify-center rounded-xl">
          <TrackIcon name={track.icon} className="size-6" />
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          {track.title}
        </h1>
        <p className="text-muted-foreground text-lg">{track.description}</p>
        {track.isFallback && <TranslationPending />}
      </header>

      {levels.length === 0 ? (
        <p className="text-muted-foreground mt-10">{t("coursesEmpty")}</p>
      ) : (
        <div className="mt-10 space-y-10">
          {levels.map(({ level, courses }) => (
            <section key={level} aria-labelledby={`level-${level}`}>
              <h2
                id={`level-${level}`}
                className="mb-4 text-2xl font-semibold tracking-tight"
              >
                {t(`level.${level}`)}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {courses.map((course) => (
                  <CourseCard key={course.slug} course={course} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
