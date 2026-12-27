import type { CourseDetailDto, LessonDetailDto } from "@/gen/types";
import type { BlockingLesson } from "./progress-notice";

/**
 * Where to send a student whose lesson is closed by order: the lesson the API marked as available.
 * It only chooses a link from the states of the API; whether a result counts is decided there.
 */
export function pickBlockingLesson(
  course: Pick<CourseDetailDto, "slug" | "modules">,
  lesson: Pick<LessonDetailDto, "state" | "slug">,
): BlockingLesson {
  if (lesson.state !== "LOCKED") return null;
  const available = course.modules
    .flatMap((module) => module.lessons)
    .find((item) => item.state === "AVAILABLE");
  return available
    ? {
        href: `/courses/${course.slug}/${available.slug}`,
        title: available.title,
      }
    : null;
}
