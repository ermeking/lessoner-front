"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@/i18n/navigation";
import {
  learningGetDashboardQueryKey,
  learningGetLessonStateQueryKey,
} from "@/gen/hooks";

/**
 * After a submission or «Lesson read»: the exercises, the dashboard and, when the lesson is
 * completed, the outline with lesson states, which is rendered on the server.
 */
export function useProgressUpdate(lessonId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  return async (lessonCompleted: boolean) => {
    if (lessonCompleted) router.refresh();
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: learningGetLessonStateQueryKey({ path: { id: lessonId } }),
      }),
      queryClient.invalidateQueries({
        queryKey: learningGetDashboardQueryKey(),
      }),
    ]);
  };
}
