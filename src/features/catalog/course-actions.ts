import type { CourseDetailDto, LessonOutlineDto } from "@/gen/types";

// Which lesson the "Start / Continue" button leads to. This only chooses a link from the
// states the API already computed (docs/DOMAIN-SHARED.md section 5.4); it grants nothing.

function allLessons(course: CourseDetailDto): LessonOutlineDto[] {
  return course.modules.flatMap((module) => module.lessons);
}

/** First lesson to open and whether the visitor has already made progress. `null` for an empty course. */
export function pickStartLesson(
  course: CourseDetailDto,
): { slug: string; resume: boolean } | null {
  const lessons = allLessons(course);
  if (lessons.length === 0) return null;
  const resume = lessons.some((lesson) => lesson.state === "COMPLETED");
  const next = lessons.find((lesson) => lesson.state === "AVAILABLE");
  return { slug: (next ?? lessons[0]).slug, resume };
}

/** First lesson of a paid course that can be read without buying it. */
export function pickPreviewLesson(
  course: CourseDetailDto,
): LessonOutlineDto | null {
  return allLessons(course).find((lesson) => lesson.isPreview) ?? null;
}
