"use client";

import { Play } from "lucide-react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { EDITOR_LANGUAGE } from "@/features/exercise/editor-language";
import { ResultsPanel } from "@/features/exercise/results-panel";
import type { RuntimeKey } from "@/gen/types";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FieldErrorText } from "@/shared/ui/form-field";
import type { Values } from "./entity-api";
import type { SolutionCheck } from "./use-solution-check";

const CodeEditor = dynamic(
  () => import("@/shared/ui/code-editor").then((m) => m.CodeEditor),
  {
    ssr: false,
    loading: () => <div className="bg-muted h-40 animate-pulse rounded-lg" />,
  },
);

export function ExerciseCodeFields({
  form,
  check,
}: {
  form: UseFormReturn<Values, unknown, Values>;
  check: SolutionCheck;
}) {
  const t = useTranslations("admin");
  const te = useTranslations("exercise");
  const runtime = useWatch({
    control: form.control,
    name: "runtime",
  }) as RuntimeKey;
  const run = () =>
    void check.run(
      String(form.getValues("solution")),
      String(form.getValues("tests")),
      runtime,
    );

  return (
    <div className="space-y-4">
      {(["starterCode", "solution", "tests"] as const).map((name) => (
        <div key={name} className="space-y-1.5">
          <p className="text-sm font-medium">{t(`fields.${name}`)}</p>
          <CodeEditor
            // The language of the editor is set once, when it is created.
            key={runtime}
            language={
              (runtime === "SQL" || runtime === "TEXT") && name === "tests"
                ? "js"
                : EDITOR_LANGUAGE[runtime]
            }
            initialCode={String(form.getValues(name) ?? "")}
            label={t(`fields.${name}`)}
            onRun={run}
            onChange={(value) =>
              form.setValue(name, value, {
                shouldDirty: true,
                shouldValidate: form.formState.isSubmitted,
              })
            }
          />
          <FieldErrorText
            error={form.getFieldState(name, form.formState).error}
            value={form.getValues(name)}
            max={20_000}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="min-h-11 px-4"
        disabled={check.running}
        onClick={run}
      >
        <Play aria-hidden />
        {check.running ? te("running") : t("exercise.runSolution")}
      </Button>
      <div role="status">
        {check.result === "broken" && <p>{te("sandboxError")}</p>}
        {check.result && check.result !== "broken" && (
          <ResultsPanel result={check.result} runtime={runtime} />
        )}
      </div>
    </div>
  );
}

export function SaveAnywayDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const t = useTranslations("admin.exercise");
  const te = useTranslations("exercise");
  return (
    <ConfirmDialog
      {...props}
      title={t("brokenTitle")}
      description={t("brokenText")}
      confirmLabel={t("brokenConfirm")}
      cancelLabel={te("cancel")}
    />
  );
}
