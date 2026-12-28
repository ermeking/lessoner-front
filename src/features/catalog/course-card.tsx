import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CourseCardDto } from "@/gen/types";
import { AccessBadge } from "./access-badge";
import { TranslationPending } from "./translation-pending";

/** A course as a ruled row: title, one line about it, lesson count and price. */
export function CourseCard({ course }: { course: CourseCardDto }) {
  const t = useTranslations("catalog");

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="border-border hover:bg-muted focus-visible:ring-ring/50 flex min-h-11 flex-col gap-2 border-t py-5 focus-visible:ring-3 focus-visible:outline-none md:px-2"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-heading text-xl leading-tight font-bold text-balance md:text-2xl">
          {course.title}
        </h3>
        <span className="flex flex-wrap items-center gap-x-2 font-mono text-xs tracking-wide uppercase">
          {t("lessonsCount", { count: course.lessonsCount })}
          {" · "}
          <AccessBadge access={course.access} price={course.price} />
        </span>
      </div>
      <p className="text-muted-foreground max-w-2xl">
        {course.shortDescription}
      </p>
      {course.isFallback && <TranslationPending variant="badge" />}
    </Link>
  );
}
