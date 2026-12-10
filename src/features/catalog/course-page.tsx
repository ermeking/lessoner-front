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
  const start = pickStartLesson(course);
  const preview = pickPreviewLesson(course);
  const needsPurchase = course.access === "PAID" && !course.hasAccess;
  const buttonClass = "min-h-11 px-5 text-base";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="border-border rounded-full border px-2.5 py-0.5 text-xs font-medium">
            {t(`level.${course.level}`)}
          </span>
          <AccessBadge access={course.access} price={course.price} />
          <span className="text-muted-foreground text-sm">
            {t("lessonsCount", { count: course.lessonsCount })}
          </span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          {course.title}
        </h1>
        <p className="text-muted-foreground text-lg">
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

      {course.description && (
        <section className="mt-10">
          <Markdown source={course.description} />
        </section>
      )}

      <section className="mt-10" aria-labelledby="course-program">
        <h2
          id="course-program"
          className="mb-4 text-2xl font-semibold tracking-tight"
        >
          {t("courseProgram")}
        </h2>
        <CourseProgram course={course} />
      </section>
    </div>
  );
}
