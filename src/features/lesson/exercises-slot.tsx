import { SquareCode } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ExerciseDto } from "@/gen/types";

/**
 * Placeholder for the exercises of a lesson. The interactive exercises (editor, runner, hints)
 * are connected in WEB-09; until then the titles are listed so the lesson structure is visible.
 */
export function ExercisesSlot({ exercises }: { exercises: ExerciseDto[] }) {
  const t = useTranslations("lesson");
  if (exercises.length === 0) return null;

  return (
    <section
      className="mt-12"
      aria-labelledby="lesson-exercises"
      data-testid="exercises-slot"
    >
      <h2
        id="lesson-exercises"
        className="mb-3 text-2xl font-semibold tracking-tight"
      >
        {t("exercisesTitle")}
      </h2>
      <ul className="space-y-2">
        {exercises.map((exercise) => (
          <li
            key={exercise.id}
            className="border-border bg-card flex min-h-11 items-center gap-3 rounded-xl border px-4 py-3"
          >
            <SquareCode
              className="text-muted-foreground size-5 shrink-0"
              aria-hidden
            />
            <span className="text-balance">{exercise.title}</span>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground mt-3 text-sm">{t("exercisesSoon")}</p>
    </section>
  );
}
