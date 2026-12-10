import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CourseCardDto } from "@/gen/types";
import { AccessBadge } from "./access-badge";
import { TranslationPending } from "./translation-pending";

export function CourseCard({ course }: { course: CourseCardDto }) {
  const t = useTranslations("catalog");

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="border-border bg-card text-card-foreground hover:bg-muted focus-visible:ring-ring/50 flex min-h-11 flex-col gap-3 rounded-xl border p-5 transition-colors focus-visible:ring-3 focus-visible:outline-none"
    >
      <h3 className="text-lg font-semibold text-balance">{course.title}</h3>
      <p className="text-muted-foreground line-clamp-3 text-sm">
        {course.shortDescription}
      </p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        <AccessBadge access={course.access} price={course.price} />
        <span className="text-muted-foreground text-xs">
          {t("lessonsCount", { count: course.lessonsCount })}
        </span>
        {course.isFallback && <TranslationPending variant="badge" />}
      </div>
    </Link>
  );
}
