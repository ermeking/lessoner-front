import { useTranslations } from "next-intl";
import type { LessonProgressResponseDto } from "@/gen/types";
import { Link } from "@/i18n/navigation";
import { isApiError } from "@/lib/api/errors";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";

/** The lesson to complete before this one is counted. */
export type BlockingLesson = { href: string; title: string } | null;

export function LessonCompleted({
  progress,
}: {
  progress: LessonProgressResponseDto;
}) {
  const t = useTranslations("lesson");
  const { nextLesson } = progress;
  return (
    <div
      role="status"
      className="border-success/40 bg-success/10 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3"
    >
      <p className="flex-1 text-lg font-semibold">
        {nextLesson ? t("completed") : t("courseCompleted")}
      </p>
      <Button asChild className="min-h-11 px-4 text-base">
        {nextLesson ? (
          <Link href={`/courses/${nextLesson.courseSlug}/${nextLesson.slug}`}>
            {t("completedNext")}
          </Link>
        ) : (
          <Link href="/dashboard">{t("toDashboard")}</Link>
        )}
      </Button>
    </div>
  );
}

/** Why the result was not saved. */
export function SaveError({
  error,
  blockingLesson,
}: {
  error: unknown;
  blockingLesson: BlockingLesson;
}) {
  const t = useTranslations("lesson");
  const errorMessage = useApiErrorMessage();
  const locked = isApiError(error) && error.code === "LESSON_LOCKED";
  return (
    <p
      role="alert"
      className="border-border bg-muted rounded-lg border px-4 py-3"
    >
      {locked && blockingLesson
        ? t.rich("lockedNotice", {
            title: blockingLesson.title,
            link: (chunks) => (
              <Link
                href={blockingLesson.href}
                className="font-medium underline underline-offset-4"
              >
                {chunks}
              </Link>
            ),
          })
        : t("notSaved", { reason: errorMessage(error) })}
    </p>
  );
}
