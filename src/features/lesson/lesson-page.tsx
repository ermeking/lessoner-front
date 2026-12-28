import { getTranslations } from "next-intl/server";
import { TranslationPending } from "@/features/catalog/translation-pending";
import { ExerciseList } from "@/features/exercise/exercise-list";
import type { CourseDetailDto, LessonDetailDto } from "@/gen/types";
import { ReportProblem } from "@/features/reports/report-problem";
import { Markdown } from "@/lib/markdown";
import { Breadcrumbs } from "./breadcrumbs";
import { CourseOutline } from "./course-outline";
import { LessonNav } from "./lesson-nav";
import { OutlineSheet } from "./outline-sheet";

export async function LessonPage({
  lesson,
  course,
}: {
  lesson: LessonDetailDto;
  course: CourseDetailDto;
}) {
  const tc = await getTranslations("common");
  const outline = (
    <CourseOutline course={course} currentLessonSlug={lesson.slug} />
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:py-10 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14">
      <aside className="hidden lg:block">
        <div className="sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto pr-2">
          {outline}
        </div>
      </aside>

      <article className="min-w-0">
        <Breadcrumbs
          course={course}
          module={lesson.module}
          lessonTitle={lesson.title}
        />
        <div className="mt-4 lg:hidden">
          <OutlineSheet>{outline}</OutlineSheet>
        </div>

        <header className="border-line mt-6 space-y-3 border-b pb-6">
          <p className="caption">
            {lesson.module.title}
            {lesson.minutes !== null && (
              <>
                {" · "}
                {tc("minutes", { minutes: lesson.minutes })}
              </>
            )}
          </p>
          <h1 className="text-3xl leading-tight font-extrabold tracking-tight text-balance md:text-5xl">
            {lesson.title}
          </h1>
          {lesson.isFallback && <TranslationPending />}
        </header>

        <div className="mt-6">
          <Markdown source={lesson.body} />
        </div>

        <ExerciseList lesson={lesson} course={course} />
        {/* Only a signed-in visitor has a lesson state. */}
        {lesson.state !== null && (
          <div className="mt-8">
            <ReportProblem lessonId={lesson.id} />
          </div>
        )}
        <LessonNav
          courseSlug={course.slug}
          prev={lesson.prev}
          next={lesson.next}
        />
      </article>
    </div>
  );
}
