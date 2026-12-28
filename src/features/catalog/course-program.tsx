import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CourseDetailDto } from "@/gen/types";
import { LessonStateIcon } from "./lesson-state-icon";

/** Modules with their lessons and the states the API computed for this visitor. */
export function CourseProgram({ course }: { course: CourseDetailDto }) {
  const t = useTranslations("catalog");
  const tc = useTranslations("common");

  return (
    <div className="space-y-8">
      {course.modules.map((module, index) => (
        <section key={module.slug} aria-labelledby={`module-${module.slug}`}>
          <h3
            id={`module-${module.slug}`}
            className="mb-2 flex items-baseline gap-3 text-lg font-semibold text-balance"
          >
            <span className="caption">
              {String(index + 1).padStart(2, "0")}
            </span>
            {module.title}
          </h3>
          <ol className="divide-border border-border divide-y border-y">
            {module.lessons.map((lesson) => {
              // Guests get `state: null`; a locked padlock is still shown for paid lessons they cannot open.
              const state =
                lesson.state ??
                (!course.hasAccess && !lesson.isPreview ? "NO_ACCESS" : null);
              return (
                <li key={lesson.slug}>
                  <Link
                    href={`/courses/${course.slug}/${lesson.slug}`}
                    className="hover:bg-muted focus-visible:bg-muted flex min-h-11 items-center gap-3 px-1 py-3 focus-visible:outline-none"
                  >
                    <span className="flex shrink-0 items-center">
                      <LessonStateIcon state={state} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-balance">{lesson.title}</span>
                      {lesson.isPreview && course.access === "PAID" && (
                        <span className="text-muted-foreground mt-0.5 inline-flex items-center gap-1 text-xs">
                          <Eye className="size-3.5" aria-hidden />
                          {t("previewBadge")}
                        </span>
                      )}
                    </span>
                    {lesson.minutes !== null && (
                      <span className="text-muted-foreground shrink-0 font-mono text-xs">
                        {tc("minutes", { minutes: lesson.minutes })}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
