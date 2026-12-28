import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CourseCardDto, LevelKey } from "@/gen/types";
import { cn } from "@/shared/lib/utils";
import { AccessBadge } from "./access-badge";

const LEVEL_ORDER: LevelKey[] = ["JUNIOR", "MIDDLE", "SENIOR"];
// Each next course stands one step higher; the last one is the summit.
const RISE = ["lg:mt-0", "lg:mt-12", "lg:mt-24", "lg:mt-36"];
const COLUMNS = [
  "lg:grid-cols-2",
  "lg:grid-cols-2",
  "lg:grid-cols-3",
  "lg:grid-cols-4",
];

/** The courses of a track as a staircase: from the first course up to the summit. */
export function CourseSteps({ courses }: { courses: CourseCardDto[] }) {
  const t = useTranslations("home");
  const tc = useTranslations("catalog");
  const sorted = [...courses].sort(
    (a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level),
  );
  const stairs = sorted.length <= RISE.length;

  return (
    <div>
      <ol
        className={cn(
          "grid",
          COLUMNS[Math.min(sorted.length, COLUMNS.length) - 1],
        )}
      >
        {sorted.map((course, index) => {
          const summit = sorted.length > 1 && index === sorted.length - 1;
          return (
            <li
              key={course.slug}
              className={cn("flex", stairs && RISE[sorted.length - 1 - index])}
            >
              <Link
                href={`/courses/${course.slug}`}
                className={cn(
                  "focus-visible:ring-ring/50 flex min-h-11 w-full flex-col gap-1.5 border-t border-l px-5 pt-4 pb-6 focus-visible:ring-3 focus-visible:outline-none",
                  summit
                    ? "border-ink bg-ink text-ink-foreground"
                    : "border-line hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "font-mono text-xs tracking-wide uppercase",
                    summit ? "text-ink-muted" : "text-muted-foreground",
                  )}
                >
                  {summit
                    ? t("stepSummit")
                    : index === 0
                      ? t("stepStart")
                      : t("stepCamp", { n: index })}
                  {" · "}
                  {tc(`level.${course.level}`)}
                </span>
                <span className="font-heading text-xl leading-tight font-bold text-balance">
                  {course.title}
                </span>
                <span className="flex flex-wrap items-center gap-x-2 font-mono text-xs">
                  {tc("lessonsCount", { count: course.lessonsCount })}
                  {" · "}
                  <AccessBadge access={course.access} price={course.price} />
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="route-line bg-primary h-[3px]" aria-hidden />
    </div>
  );
}
