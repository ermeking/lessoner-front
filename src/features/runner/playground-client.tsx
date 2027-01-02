"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import type { RuntimeKey } from "@/gen/types";
import { Button } from "@/shared/ui/button";
import { runExercise } from "./run-exercise";

const CODE = `function sum(a, b) {
  return a + b;
}
`;
const TESTS = `test({ ru: 'Функция sum объявлена', en: 'Function sum is declared' }, () => {
  expect(typeof sum).toBe('function');
});

test({ ru: 'Складывает числа', en: 'Adds numbers' }, () => {
  expect(sum(2, 3)).toBe(5);
});
`;
const FIELD =
  "border-border bg-muted w-full rounded-md border p-2 font-mono text-sm";

/** Dev page: any code against any tests, the raw RunResult below. */
export function PlaygroundClient() {
  const locale = useLocale();
  const [code, setCode] = useState(CODE);
  const [tests, setTests] = useState(TESTS);
  const [runtime, setRuntime] = useState<RuntimeKey>("JS");
  const [result, setResult] = useState("");
  const [running, setRunning] = useState(false);

  async function run() {
    setRunning(true);
    setResult("");
    const started = performance.now();
    try {
      const value = await runExercise({ code, tests, locale, runtime });
      const ms = Math.round(performance.now() - started);
      setResult(JSON.stringify({ ...value, ms }, null, 2));
    } catch (error) {
      setResult(String(error));
    }
    setRunning(false);
  }

  return (
    <div className="space-y-4">
      <label className="block space-y-1 text-sm">
        <span>{"Runtime"}</span>
        <select
          className={FIELD}
          value={runtime}
          onChange={(event) => setRuntime(event.target.value as RuntimeKey)}
        >
          <option>{"JS"}</option>
          <option>{"SQL"}</option>
          <option>{"PYTHON"}</option>
          <option>{"TEXT"}</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>{"Code"}</span>
        <textarea
          className={FIELD}
          rows={8}
          spellCheck={false}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span>{"Tests"}</span>
        <textarea
          className={FIELD}
          rows={8}
          spellCheck={false}
          value={tests}
          onChange={(event) => setTests(event.target.value)}
        />
      </label>
      <Button onClick={run} disabled={running} className="min-h-11 px-5">
        {running ? "Running…" : "Run"}
      </Button>
      {result && (
        <pre
          data-testid="result"
          className={`${FIELD} break-words whitespace-pre-wrap`}
        >
          {result}
        </pre>
      )}
    </div>
  );
}
