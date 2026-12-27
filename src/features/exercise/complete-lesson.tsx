"use client";

import { useTranslations } from "next-intl";
import { useLearningCompleteLesson } from "@/gen/hooks";
import type { LessonStateKey } from "@/gen/types";
import { Button } from "@/shared/ui/button";
import { LoginNotice } from "./login-notice";
import {
  type BlockingLesson,
  LessonCompleted,
  SaveError,
} from "./progress-notice";
import { useProgressUpdate } from "./use-progress-update";

/** For lessons without exercises: the student says that the text is read. */
export function CompleteLesson({
  lessonId,
  state,
  blockingLesson,
}: {
  lessonId: string;
  state: LessonStateKey | null;
  blockingLesson: BlockingLesson;
}) {
  const t = useTranslations("lesson");
  const updateProgress = useProgressUpdate(lessonId);
  const complete = useLearningCompleteLesson({
    mutation: {
      onSuccess: (progress) => updateProgress(progress.lessonCompleted),
    },
  });

  if (state === null)
    return (
      <div className="mt-10">
        <LoginNotice />
      </div>
    );
  if (complete.isSuccess)
    return (
      <div className="mt-10">
        <LessonCompleted progress={complete.data} />
      </div>
    );
  if (state === "COMPLETED") return null;
  return (
    <div className="mt-10 space-y-3">
      <Button
        className="min-h-11 px-5 text-base"
        disabled={complete.isPending}
        onClick={() => complete.mutate({ path: { id: lessonId } })}
      >
        {t("markRead")}
      </Button>
      {complete.isError && (
        <SaveError error={complete.error} blockingLesson={blockingLesson} />
      )}
    </div>
  );
}
