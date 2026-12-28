import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { CourseDetailDto } from "@/gen/types";
import { Markdown } from "@/lib/markdown";
import { Button } from "@/shared/ui/button";
import { AccessBadge } from "./access-badge";
import { pickPreviewLesson, pickStartLesson } from "./course-actions";
import { CourseProgram } from "./course-program";
import { TranslationPending } from "./translation-pending";

export async function CoursePage({ course }: { course: CourseDetailDto }) {
  const t = await getTranslations("catalog");
  const tn = await getTranslations("nav");
  const start = pickStartLesson(course);
  const preview = pickPreviewLesson(course);
  const needsPurchase = course.access === "PAID" && !course.hasAccess;
  const buttonClass = "min-h-12 px-6 text-base";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
      <header className="flex max-w-4xl flex-col items-start gap-4">
        <p className="caption flex flex-wrap items-center gap-x-2">
          <Link href="/tracks" className="underline-offset-4 hover:underline">
            {tn("catalog")}
          </Link>
          {" / "}
          {t(`level.${course.level}`)}
          {" · "}
          <AccessBadge access={course.access} price={course.price} />
          {" · "}
          {t("lessonsCount", { count: course.lessonsCount })}
        </p>
        <h1 className="text-4xl leading-tight font-extrabold tracking-tight text-balance md:text-6xl">
          {course.title}
        </h1>
        <p className="text-muted-foreground text-lg md:text-xl">
          {course.shortDescription}
        </p>
        {course.isFallback && <TranslationPending />}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {needsPurchase ? (
            <>
              <Button size="lg" className={buttonClass} disabled>
                {t("comingSoon")}
              </Button>
              {preview && (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className={buttonClass}
                >
                  <Link href={`/courses/${course.slug}/${preview.slug}`}>
                    {t("readPreview")}
                  </Link>
                </Button>
              )}
            </>
          ) : (
            start && (
              <Button asChild size="lg" className={buttonClass}>
                <Link href={`/courses/${course.slug}/${start.slug}`}>
                  {start.resume ? t("continueCourse") : t("startCourse")}
                </Link>
              </Button>
            )
          )}
        </div>
      </header>

      <div className="border-line mt-10 grid gap-x-8 gap-y-10 border-t pt-10 lg:grid-cols-12">
        {course.description && (
          <section className="lg:col-span-5">
            <Markdown source={course.description} />
          </section>
        )}
        <section
          className="border-primary border-l-[3px] pl-5 md:pl-6 lg:col-span-7"
          aria-labelledby="course-program"
        >
          <h2
            id="course-program"
            className="mb-6 text-2xl font-bold tracking-tight md:text-3xl"
          >
            {t("courseProgram")}
          </h2>
          <CourseProgram course={course} />
        </section>
      </div>
    </div>
  );
}
