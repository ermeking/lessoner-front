import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { LevelKey, TrackDetailDto } from "@/gen/types";
import { CourseCard } from "./course-card";
import { TranslationPending } from "./translation-pending";

const LEVEL_ORDER: LevelKey[] = ["JUNIOR", "MIDDLE", "SENIOR"];

export async function TrackPage({ track }: { track: TrackDetailDto }) {
  const t = await getTranslations("catalog");
  const tn = await getTranslations("nav");
  const levels = LEVEL_ORDER.map((level) => ({
    level,
    courses: track.courses.filter((course) => course.level === level),
  })).filter((group) => group.courses.length > 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
      <header className="border-line flex max-w-3xl flex-col items-start gap-4 pb-8">
        <Link
          href="/tracks"
          className="caption underline-offset-4 hover:underline"
        >
          {tn("catalog")}
        </Link>
        <h1 className="font-heading text-4xl leading-tight font-extrabold tracking-tight text-balance md:text-6xl">
          {track.title}
        </h1>
        <p className="text-muted-foreground text-lg md:text-xl">
          {track.description}
        </p>
        {track.isFallback && <TranslationPending />}
      </header>

      {levels.length === 0 ? (
        <p className="text-muted-foreground border-line border-t pt-8">
          {t("coursesEmpty")}
        </p>
      ) : (
        <div className="border-line border-t">
          {levels.map(({ level, courses }) => (
            <section
              key={level}
              aria-labelledby={`level-${level}`}
              className="border-line grid gap-x-8 gap-y-2 border-b py-8 lg:grid-cols-12"
            >
              <h2
                id={`level-${level}`}
                className="font-heading text-2xl font-bold tracking-tight lg:col-span-3"
              >
                {t(`level.${level}`)}
              </h2>
              <div className="border-border border-b lg:col-span-9">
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
