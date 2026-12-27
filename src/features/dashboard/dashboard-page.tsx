"use client";

import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { TranslationPending } from "@/features/catalog/translation-pending";
import { useLearningGetDashboard } from "@/gen/hooks";
import type { DashboardCourseResponseDto, LocaleKey } from "@/gen/types";
import { Link } from "@/i18n/navigation";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";

/** `suggestions`: free courses for a student who has not started anything, rendered on the server. */
export function DashboardPage({ suggestions }: { suggestions: ReactNode }) {
  const t = useTranslations("dashboard");
  const tc = useTranslations("common");
  const locale = useLocale() as LocaleKey;
  const errorMessage = useApiErrorMessage();
  const dashboard = useLearningGetDashboard({ query: { locale } });

  if (dashboard.isPending) {
    return (
      <div className="space-y-6" aria-hidden>
        <div className="bg-muted h-36 animate-pulse rounded-xl" />
        <div className="bg-muted h-24 animate-pulse rounded-xl" />
      </div>
    );
  }
  if (dashboard.isError) {
    return (
      <div role="alert" className="space-y-3">
        <p>{errorMessage(dashboard.error)}</p>
        <Button
          className="min-h-11 px-4"
          onClick={() => void dashboard.refetch()}
        >
          {tc("retry")}
        </Button>
      </div>
    );
  }

  const { continue: next, courses } = dashboard.data;
  if (courses.length === 0) {
    return (
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">{t("emptyTitle")}</h2>
        <p className="text-muted-foreground">{t("emptyText")}</p>
        {suggestions}
        <Button asChild variant="outline" className="min-h-11 px-4">
          <Link href="/tracks">{t("toCatalog")}</Link>
        </Button>
      </section>
    );
  }

  return (
    <div className="space-y-10">
      {next && (
        <section className="border-border bg-card flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="text-muted-foreground text-sm font-medium">
              {t("continueTitle")}
            </h2>
            <p className="text-xl font-semibold text-balance">
              {next.lessonTitle}
            </p>
            <p className="text-muted-foreground">{next.courseTitle}</p>
          </div>
          <Button asChild className="min-h-11 px-5 text-base">
            <Link href={`/courses/${next.courseSlug}/${next.lessonSlug}`}>
              {t("continue")}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </section>
      )}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">{t("myCourses")}</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <li key={course.slug}>
              <CourseProgress course={course} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function CourseProgress({ course }: { course: DashboardCourseResponseDto }) {
  const t = useTranslations("dashboard");
  const label = t("progress", {
    completed: course.completedLessons,
    total: course.totalLessons,
  });
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="border-border bg-card hover:bg-muted focus-visible:ring-ring/50 flex h-full flex-col gap-3 rounded-xl border p-5 transition-colors focus-visible:ring-3 focus-visible:outline-none"
    >
      <h3 className="text-lg font-semibold text-balance">{course.title}</h3>
      {course.isFallback && <TranslationPending variant="badge" />}
      <div className="mt-auto space-y-2">
        <div
          role="progressbar"
          aria-label={label}
          aria-valuenow={course.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="bg-secondary h-2 overflow-hidden rounded-full"
        >
          <div
            className="bg-success h-full rounded-full"
            style={{ width: `${course.percent}%` }}
          />
        </div>
        <p className="text-muted-foreground text-sm">{label}</p>
      </div>
    </Link>
  );
}
