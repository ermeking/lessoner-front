"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CircleCheck, Lightbulb, Play, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  learningGetLessonStateQueryKey,
  useLearningGetLessonState,
  useLearningOpenHint,
  useLearningSubmit,
} from "@/gen/hooks";
import type {
  ExerciseDto,
  ExerciseStateResponseDto,
  LessonStateResponseDto,
} from "@/gen/types";
import {
  releasePython,
  runExercise,
  warmUpPython,
} from "@/features/runner/run-exercise";
import type { RunResult } from "@/features/runner/types";
import { Button } from "@/shared/ui/button";
import { CodeEditor } from "@/shared/ui/code-editor";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { loadDraft, saveDraft } from "./draft";
import { EDITOR_LANGUAGE } from "./editor-language";
import { LoginNotice } from "./login-notice";
import {
  type BlockingLesson,
  LessonCompleted,
  SaveError,
} from "./progress-notice";
import { ResultsPanel } from "./results-panel";
import { Solution } from "./solution";
import { isSameSheet } from "./text-sheet";
import { TextSheetForm } from "./text-sheet-form";
import { useProgressUpdate } from "./use-progress-update";

export type WorkspaceExercise = Pick<
  ExerciseDto,
  "id" | "title" | "runtime" | "starterCode" | "tests"
>;

type Props = {
  lessonId: string;
  exercise: WorkspaceExercise;
  /** Rendered on the server by lib/markdown. */
  hints: ReactNode[];
  isGuest: boolean;
  blockingLesson: BlockingLesson;
};

const NO_PROGRESS = { passed: false, openedHints: 0, lastCode: null };

/** For a signed-in student: waits for the saved progress, because the editor starts with the last code. */
export function ExerciseWorkspace(props: Props) {
  const { lessonId, exercise, isGuest } = props;
  const state = useLearningGetLessonState(
    { path: { id: lessonId } },
    { query: { enabled: !isGuest } },
  );
  if (!isGuest && state.isPending) return <WorkspaceSkeleton />;
  // If the progress did not load, the exercise still works.
  const saved = state.data?.exercises.find(
    (item) => item.exerciseId === exercise.id,
  );
  return <Workspace {...props} saved={saved ?? NO_PROGRESS} />;
}

export function WorkspaceSkeleton() {
  return <div className="bg-muted h-52 animate-pulse rounded-lg" aria-hidden />;
}

/** Editor, run, results, hints and the solution. Browser only: the first render already reads the draft. */
function Workspace({
  lessonId,
  exercise,
  hints,
  isGuest,
  blockingLesson,
  saved,
}: Props & { saved: Omit<ExerciseStateResponseDto, "exerciseId"> }) {
  const t = useTranslations("exercise");
  const locale = useLocale();
  const isText = exercise.runtime === "TEXT";
  const [code, setCode] = useState(() => {
    const last = loadDraft(exercise.id) ?? saved.lastCode;
    if (last === null) return exercise.starterCode;
    return isText && !isSameSheet(last, exercise.starterCode)
      ? exercise.starterCode
      : last;
  });
  const [editorKey, setEditorKey] = useState(0);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [broken, setBroken] = useState(false);
  // The guest's hints live here; for a student it is the number just opened, before the API answers.
  const [localHints, setLocalHints] = useState(0);
  const openedHints = Math.max(localHints, saved.openedHints);

  const queryClient = useQueryClient();
  const updateProgress = useProgressUpdate(lessonId);
  const submit = useLearningSubmit({
    mutation: {
      onSuccess: (progress) => updateProgress(progress.lessonCompleted),
    },
  });
  const openHint = useLearningOpenHint({
    mutation: {
      onSuccess: ({ openedLevel }) =>
        queryClient.setQueryData<LessonStateResponseDto>(
          learningGetLessonStateQueryKey({ path: { id: lessonId } }),
          (data) =>
            data && {
              exercises: data.exercises.map((item) =>
                item.exerciseId === exercise.id
                  ? { ...item, openedHints: openedLevel }
                  : item,
              ),
            },
        ),
    },
  });

  function change(next: string) {
    setCode(next);
    saveDraft(exercise.id, next, exercise.starterCode);
  }

  function reset() {
    change(exercise.starterCode);
    setEditorKey((key) => key + 1);
    setResult(null);
    setBroken(false);
    submit.reset();
  }

  function showNextHint() {
    const level = openedHints + 1;
    setLocalHints(level);
    // Not saved — not a problem for reading: the next hint sends its own, higher level.
    if (!isGuest)
      openHint.mutate({ path: { id: exercise.id }, body: { level } });
  }

  // On a phone the button is often at the bottom of the screen: without this nothing seems to happen.
  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result || broken) answer.current?.scrollIntoView({ block: "nearest" });
  }, [result, broken]);

  const isPython = exercise.runtime === "PYTHON";
  useEffect(() => (isPython ? releasePython : undefined), [isPython]);

  async function run() {
    if (running) return;
    setRunning(true);
    setBroken(false);
    submit.reset();
    try {
      const run = await runExercise({
        code,
        tests: exercise.tests,
        locale,
        runtime: exercise.runtime,
      });
      setResult(run);
      // Every check is saved, the failed ones too: they show which exercises are hard.
      if (!isGuest) {
        submit.mutate({
          path: { id: exercise.id },
          body: {
            code,
            passed: run.status === "passed",
            testsPassed: run.results.filter((test) => test.passed).length,
            testsTotal: run.results.length,
          },
        });
      }
    } catch {
      // Not the student's fault: the browser did not let the sandbox start.
      setResult(null);
      setBroken(true);
    } finally {
      setRunning(false);
      if (isPython) warmUpPython(); // the next run starts at once
    }
  }

  return (
    <div className="space-y-4">
      {saved.passed && (
        <p className="text-success flex items-center gap-2 font-medium">
          <CircleCheck className="size-5" aria-hidden />
          {t("solved")}
        </p>
      )}
      {/* Python starts slowly: begin as soon as the student is about to write. */}
      <div onFocus={isPython ? warmUpPython : undefined}>
        {isText ? (
          <TextSheetForm
            sheet={code}
            label={t("sheetLabel", { title: exercise.title })}
            results={result?.results}
            onChange={change}
            onSubmit={run}
          />
        ) : (
          <CodeEditor
            key={editorKey}
            initialCode={code}
            label={t("editorLabel", { title: exercise.title })}
            language={EDITOR_LANGUAGE[exercise.runtime]}
            onChange={change}
            onRun={run}
          />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={run}
          disabled={running}
          className="min-h-11 flex-1 px-5 text-base sm:flex-none"
        >
          <Play aria-hidden />
          {running ? t("running") : t("run")}
        </Button>
        <ConfirmDialog
          trigger={
            <Button
              variant="outline"
              disabled={running || code === exercise.starterCode}
              className="min-h-11 px-4 text-base"
            >
              <RotateCcw aria-hidden />
              {t("reset")}
            </Button>
          }
          title={t(isText ? "textResetTitle" : "resetTitle")}
          description={t(isText ? "textResetText" : "resetText")}
          confirmLabel={t("resetConfirm")}
          cancelLabel={t("cancel")}
          onConfirm={reset}
        />
      </div>

      <div ref={answer} role="status" className="scroll-my-4">
        {running && isPython && !result && <p>{t("startingPython")}</p>}
        {broken && <p>{t("sandboxError")}</p>}
        {result && <ResultsPanel result={result} runtime={exercise.runtime} />}
      </div>

      {isGuest && result && <LoginNotice />}
      {submit.data?.lessonCompleted && (
        <LessonCompleted progress={submit.data} />
      )}
      {submit.isError && (
        <SaveError error={submit.error} blockingLesson={blockingLesson} />
      )}

      {hints.length > 0 && (
        <div className="space-y-3">
          <ol className="space-y-3">
            {hints.slice(0, openedHints).map((hint, index) => (
              <li
                key={index}
                className="border-border rounded-lg border px-4 py-3"
              >
                <p className="text-muted-foreground mb-1 text-sm font-medium">
                  {t("hintTitle", { number: index + 1 })}
                </p>
                {hint}
              </li>
            ))}
          </ol>
          {openedHints < hints.length && (
            <Button
              variant="ghost"
              className="min-h-11 px-3 text-base"
              onClick={showNextHint}
            >
              <Lightbulb aria-hidden />
              {t("openHint", { number: openedHints + 1, total: hints.length })}
            </Button>
          )}
        </div>
      )}

      {!isGuest && (
        <Solution
          exerciseId={exercise.id}
          isText={isText}
          isOpen={saved.passed || openedHints >= hints.length}
        />
      )}
    </div>
  );
}
