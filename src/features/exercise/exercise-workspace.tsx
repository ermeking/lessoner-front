"use client";

import { Lightbulb, Play, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import type { ExerciseDto } from "@/gen/types";
import { Link, usePathname } from "@/i18n/navigation";
import { runExercise } from "@/features/runner/run-exercise";
import type { RunResult } from "@/features/runner/types";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { CodeEditor } from "./code-editor";
import { loadDraft, saveDraft } from "./draft";
import { ResultsPanel } from "./results-panel";

export type WorkspaceExercise = Pick<
  ExerciseDto,
  "id" | "title" | "starterCode" | "tests"
>;

/** Editor, run, results and hints. Browser only: the first render already reads the draft. */
export function ExerciseWorkspace({
  exercise,
  hints,
  isGuest,
}: {
  exercise: WorkspaceExercise;
  /** Rendered on the server by lib/markdown. */
  hints: ReactNode[];
  isGuest: boolean;
}) {
  const t = useTranslations("exercise");
  const locale = useLocale();
  const pathname = usePathname();
  const [code, setCode] = useState(
    () => loadDraft(exercise.id) ?? exercise.starterCode,
  );
  const [editorKey, setEditorKey] = useState(0);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [broken, setBroken] = useState(false);
  const [openedHints, setOpenedHints] = useState(0);

  function change(next: string) {
    setCode(next);
    saveDraft(exercise.id, next, exercise.starterCode);
  }

  function reset() {
    change(exercise.starterCode);
    setEditorKey((key) => key + 1);
    setResult(null);
    setBroken(false);
  }

  async function run() {
    if (running) return;
    setRunning(true);
    setBroken(false);
    try {
      setResult(await runExercise({ code, tests: exercise.tests, locale }));
    } catch {
      // Not the student's fault: the browser did not let the sandbox start.
      setResult(null);
      setBroken(true);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <CodeEditor
        key={editorKey}
        initialCode={code}
        label={t("editorLabel", { title: exercise.title })}
        onChange={change}
        onRun={run}
      />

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
          title={t("resetTitle")}
          description={t("resetText")}
          confirmLabel={t("resetConfirm")}
          cancelLabel={t("cancel")}
          onConfirm={reset}
        />
      </div>

      <div role="status">
        {broken && <p>{t("sandboxError")}</p>}
        {result && <ResultsPanel result={result} />}
      </div>

      {isGuest && result && (
        <p className="border-border bg-muted rounded-lg border px-4 py-3">
          {t.rich("guestNotice", {
            login: (chunks) => (
              <Link
                href={{ pathname: "/login", query: { next: pathname } }}
                className="font-medium underline underline-offset-4"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>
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
              onClick={() => setOpenedHints((count) => count + 1)}
            >
              <Lightbulb aria-hidden />
              {t("openHint", { number: openedHints + 1, total: hints.length })}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
