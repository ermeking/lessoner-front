"use client";

import { useLocale } from "next-intl";
import { useState } from "react";
import { runExercise } from "@/features/runner/run-exercise";
import type { RuntimeKey } from "@/gen/types";
import type { RunResult } from "@/features/runner/types";

export type SolutionCheck = ReturnType<typeof useSolutionCheck>;

/** Runs the reference solution against the tests, the same way the student's code is run. */
export function useSolutionCheck() {
  const locale = useLocale();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | "broken" | null>(null);

  async function run(
    solution: string,
    tests: string,
    runtime: RuntimeKey,
  ): Promise<boolean> {
    setRunning(true);
    try {
      const value = await runExercise({
        code: solution,
        tests,
        locale,
        runtime,
      });
      setResult(value);
      return value.status === "passed";
    } catch {
      setResult("broken");
      return false;
    } finally {
      setRunning(false);
    }
  }
  return { running, result, run };
}
