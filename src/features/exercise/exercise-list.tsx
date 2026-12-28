import { getTranslations } from "next-intl/server";
import { TranslationPending } from "@/features/catalog/translation-pending";
import type { CourseDetailDto, LessonDetailDto } from "@/gen/types";
import { ReportProblem } from "@/features/reports/report-problem";
import { Markdown } from "@/lib/markdown";
import { pickBlockingLesson } from "./blocking-lesson";
import { CompleteLesson } from "./complete-lesson";
import { ExerciseWorkspaceLoader } from "./exercise-workspace-loader";

/** Exercises under the lesson text. Statements and hints are rendered on the server. */
export async function ExerciseList({
  lesson,
  course,
}: {
  lesson: LessonDetailDto;
  course: CourseDetailDto;
}) {
  const t = await getTranslations("lesson");
  const blockingLesson = pickBlockingLesson(course, lesson);
  if (lesson.exercises.length === 0) {
    return (
      <CompleteLesson
        lessonId={lesson.id}
        state={lesson.state}
        blockingLesson={blockingLesson}
      />
    );
  }

  return (
    <section className="mt-12" aria-labelledby="lesson-exercises">
      <h2
        id="lesson-exercises"
        className="mb-4 text-2xl font-semibold tracking-tight"
      >
        {t("exercisesTitle")}
      </h2>
      <div className="space-y-12">
        {lesson.exercises.map((exercise) => (
          <article
            key={exercise.id}
            aria-labelledby={`exercise-${exercise.slug}`}
            className="space-y-4"
          >
            <h3
              id={`exercise-${exercise.slug}`}
              className="text-xl font-semibold text-balance"
            >
              {exercise.title}
            </h3>
            {exercise.isFallback && !lesson.isFallback && (
              <TranslationPending variant="badge" />
            )}
            <Markdown source={exercise.statement} />
            <ExerciseWorkspaceLoader
              lessonId={lesson.id}
              blockingLesson={blockingLesson}
              exercise={{
                id: exercise.id,
                title: exercise.title,
                runtime: exercise.runtime,
                starterCode: exercise.starterCode,
                tests: exercise.tests,
              }}
              hints={exercise.hints.map((hint, index) => (
                <Markdown key={index} source={hint} />
              ))}
              // Only a signed-in visitor has a lesson state (docs/DOMAIN-SHARED.md, section 5.4).
              isGuest={lesson.state === null}
            />
            {lesson.state !== null && (
              <ReportProblem lessonId={lesson.id} exerciseId={exercise.id} />
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
