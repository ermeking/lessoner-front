import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { CourseDetailDto, TrackDetailDto } from "@/gen/types";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { AccessBadge } from "./access-badge";
import { CourseSteps } from "./course-steps";

const PROGRAM_LESSONS = 5;
const number = (index: number) => String(index + 1).padStart(2, "0");

export async function HomePage({
  tracks,
  startCourse,
}: {
  tracks: TrackDetailDto[];
  startCourse: CourseDetailDto | null;
}) {
  const t = await getTranslations("home");
  const tc = await getTranslations("catalog");
  const tm = await getTranslations("common");
  const steps = ["Read", "Practice", "Progress"] as const;
  const routes = tracks.filter((track) => track.courses.length > 0);
  const [firstModule, ...otherModules] = startCourse?.modules ?? [];

  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:py-16 lg:grid-cols-12 lg:gap-8">
        <div className="flex flex-col items-start gap-6 lg:col-span-7">
          <p className="caption">{t("heroKicker")}</p>
          <h1 className="font-heading text-[2rem] leading-[1.05] font-extrabold tracking-tight text-balance sm:text-4xl md:text-6xl lg:text-5xl xl:text-6xl">
            {t("heroTitle")}
          </h1>
          <p className="text-muted-foreground max-w-xl text-lg md:text-xl">
            {t("heroSubtitle")}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="min-h-12 px-6 text-base">
              <Link href="/tracks">{t("startFree")}</Link>
            </Button>
            {routes.length > 0 && (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-line min-h-12 bg-transparent px-6 text-base"
              >
                <a href="#route">{t("viewRoute")}</a>
              </Button>
            )}
          </div>
          <p className="border-border text-muted-foreground w-full max-w-xl border-t pt-3 font-mono text-xs">
            {t("languages")}
          </p>
        </div>

        {startCourse && firstModule && (
          <aside className="lg:col-span-5">
            <div className="border-line bg-card text-card-foreground border">
              <div className="border-line flex flex-col gap-1 border-b px-5 py-4">
                <p className="caption flex flex-wrap items-center gap-x-2">
                  {tc(`level.${startCourse.level}`)}
                  {" · "}
                  <AccessBadge
                    access={startCourse.access}
                    price={startCourse.price}
                  />
                  {" · "}
                  {tc("lessonsCount", { count: startCourse.lessonsCount })}
                </p>
                <Link
                  href={`/courses/${startCourse.slug}`}
                  className="font-heading text-2xl leading-tight font-bold text-balance underline-offset-4 hover:underline"
                >
                  {startCourse.title}
                </Link>
              </div>
              <p className="caption px-5 pt-3 pb-2">{firstModule.title}</p>
              <ol>
                {firstModule.lessons
                  .slice(0, PROGRAM_LESSONS)
                  .map((lesson, index) => (
                    <li key={lesson.slug}>
                      <Link
                        href={`/courses/${startCourse.slug}/${lesson.slug}`}
                        className="border-border hover:bg-muted flex min-h-11 items-center gap-3 border-t px-5 py-2"
                      >
                        <span
                          className={cn(
                            "size-2 shrink-0",
                            index === 0
                              ? "bg-primary"
                              : "border-foreground border",
                          )}
                          aria-hidden
                        />
                        <span
                          className={cn(
                            "min-w-0 flex-1",
                            index === 0 && "font-semibold",
                          )}
                        >
                          {lesson.title}
                        </span>
                        {lesson.minutes !== null && (
                          <span className="font-mono text-xs">
                            {tm("minutes", { minutes: lesson.minutes })}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
              </ol>
              {otherModules.map((module, index) => (
                <p
                  key={module.slug}
                  className={cn(
                    "caption flex justify-between gap-3 border-t px-5 py-3",
                    index === 0 ? "border-line" : "border-border",
                  )}
                >
                  <span>{module.title}</span>
                  <span>
                    {tc("lessonsCount", { count: module.lessons.length })}
                  </span>
                </p>
              ))}
            </div>
            <p className="text-muted-foreground mt-2 font-mono text-xs">
              {tc("courseProgram")}
            </p>
          </aside>
        )}
      </section>

      <section
        id="route"
        className="border-line bg-card text-card-foreground scroll-mt-4 border-y"
        aria-labelledby="home-route"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-8">
            <div className="flex flex-col gap-3 lg:col-span-6">
              <p className="caption">{number(1)}</p>
              <h2
                id="home-route"
                className="font-heading text-3xl leading-tight font-extrabold tracking-tight text-balance md:text-4xl"
              >
                {t("routeTitle")}
              </h2>
            </div>
            <p className="border-border text-muted-foreground border-t pt-3 lg:col-span-5 lg:col-start-8">
              {t("routeText")}
            </p>
          </div>

          {routes.length === 0 ? (
            <p className="text-muted-foreground mt-8">{tc("tracksEmpty")}</p>
          ) : (
            <div className="mt-10 flex flex-col gap-12">
              {routes.map((track) => (
                <div
                  key={track.slug}
                  className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8"
                >
                  <div className="flex flex-col gap-2 lg:col-span-4">
                    <Link
                      href={`/tracks/${track.slug}`}
                      className="font-heading w-fit text-2xl leading-tight font-bold text-balance underline-offset-4 hover:underline"
                    >
                      {track.title}
                    </Link>
                    <p className="text-muted-foreground text-sm">
                      {track.description}
                    </p>
                  </div>
                  <div className="lg:col-span-8">
                    <CourseSteps courses={track.courses} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        className="mx-auto grid max-w-6xl gap-6 px-4 py-12 md:py-16 lg:grid-cols-12 lg:gap-8"
        aria-labelledby="home-how"
      >
        <div className="flex flex-col gap-3 lg:col-span-5">
          <p className="caption">{number(2)}</p>
          <h2
            id="home-how"
            className="font-heading text-3xl leading-tight font-extrabold tracking-tight text-balance md:text-4xl"
          >
            {t("howTitle")}
          </h2>
        </div>
        <ol className="border-line border-b lg:col-span-6 lg:col-start-7">
          {steps.map((key, index) => (
            <li
              key={key}
              className={cn(
                "flex gap-5 border-t py-4",
                index === 0 ? "border-line" : "border-border",
              )}
            >
              <span className="caption w-7 shrink-0 pt-1">{number(index)}</span>
              <div>
                <h3 className="font-semibold">{t(`step${key}Title`)}</h3>
                <p className="text-muted-foreground">{t(`step${key}Text`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="bg-ink text-ink-foreground"
        aria-labelledby="home-pricing"
      >
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:py-16 lg:grid-cols-12 lg:items-end">
          <div className="flex flex-col gap-2 lg:col-span-7">
            <h2
              id="home-pricing"
              className="text-ink-muted font-mono text-xs tracking-wide uppercase"
            >
              {number(3)}
              {" — "}
              {t("pricingTitle")}
            </h2>
            <p className="font-heading text-7xl leading-none font-extrabold tracking-tight md:text-9xl">
              {t("priceAmount")}
            </p>
            <p className="text-xl">{t("priceNote")}</p>
          </div>
          <p className="border-ink-muted border-t pt-4 text-lg lg:col-span-4 lg:col-start-9">
            {t("pricingText")}
          </p>
        </div>
      </section>
    </>
  );
}
