import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { LessonLinkDto } from "@/gen/types";

const linkClass =
  "flex min-h-11 flex-1 flex-col justify-center gap-1 border-y border-line px-1 py-4 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export async function LessonNav({
  courseSlug,
  prev,
  next,
}: {
  courseSlug: string;
  prev: LessonLinkDto | null;
  next: LessonLinkDto | null;
}) {
  const t = await getTranslations("lesson");
  if (!prev && !next) return null;

  return (
    <nav
      aria-label={t("navLabel")}
      className="mt-12 flex flex-col gap-3 sm:flex-row"
    >
      {prev ? (
        <Link
          href={`/courses/${courseSlug}/${prev.slug}`}
          rel="prev"
          className={linkClass}
        >
          <span className="caption flex items-center gap-1">
            <ChevronLeft className="size-3.5" aria-hidden />
            {t("prev")}
          </span>
          <span className="font-heading text-xl font-bold text-balance">
            {prev.title}
          </span>
        </Link>
      ) : (
        <span className="hidden flex-1 sm:block" />
      )}
      {next ? (
        <Link
          href={`/courses/${courseSlug}/${next.slug}`}
          rel="next"
          className={`${linkClass} sm:text-right`}
        >
          <span className="caption flex items-center gap-1 sm:justify-end">
            {t("next")}
            <ChevronRight className="size-3.5" aria-hidden />
          </span>
          <span className="font-heading text-xl font-bold text-balance">
            {next.title}
          </span>
        </Link>
      ) : (
        <span className="hidden flex-1 sm:block" />
      )}
    </nav>
  );
}
