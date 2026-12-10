import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CourseDetailDto } from "@/gen/types";
import { LessonStateIcon } from "@/features/catalog/lesson-state-icon";
import { cn } from "@/shared/lib/utils";

/** Table of contents of the course for the lesson page (sidebar on desktop, slide-over on phones). */
export function CourseOutline({
  course,
  currentLessonSlug,
}: {
  course: CourseDetailDto;
  currentLessonSlug: string;
}) {
  const t = useTranslations("catalog");

  return (
    <nav aria-label={course.title} className="space-y-5 text-sm">
      {course.modules.map((module) => (
        <section key={module.slug}>
          <h3 className="mb-1 px-2 font-semibold text-balance">
            {module.title}
          </h3>
          <ol>
            {module.lessons.map((lesson) => {
              const current = lesson.slug === currentLessonSlug;
              const state =
                lesson.state ??
                (!course.hasAccess && !lesson.isPreview ? "NO_ACCESS" : null);
              return (
                <li key={lesson.slug}>
                  <Link
                    href={`/courses/${course.slug}/${lesson.slug}`}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "hover:bg-muted focus-visible:ring-ring/50 flex min-h-11 items-center gap-2 rounded-md px-2 py-2 transition-colors focus-visible:ring-3 focus-visible:outline-none",
                      current &&
                        "bg-secondary text-secondary-foreground font-medium",
                    )}
                  >
                    <span className="flex shrink-0 items-center">
                      <LessonStateIcon state={state} className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 text-balance">
                      {lesson.title}
                    </span>
                    {lesson.isPreview && course.access === "PAID" && (
                      <Eye
                        className="text-muted-foreground size-4 shrink-0"
                        aria-label={t("previewBadge")}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </nav>
  );
}
