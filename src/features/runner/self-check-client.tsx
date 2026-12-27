"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { runAllChecks, type CheckResult } from "./self-check";

// Part of the dev page. Open it in each browser/device and press the button.
export function SelfCheckClient() {
  const [results, setResults] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState("");

  async function run() {
    setRunning(true);
    setResults([]);
    setReport("");
    const all = await runAllChecks((done) =>
      setResults((prev) => [...prev, done]),
    );
    setReport(
      JSON.stringify(
        {
          userAgent: navigator.userAgent,
          verdict: all.every((r) => r.ok) ? "PASS" : "FAIL",
          results: all,
        },
        null,
        2,
      ),
    );
    setRunning(false);
  }

  const verdict = report
    ? results.every((r) => r.ok)
      ? "PASS"
      : "FAIL"
    : null;

  return (
    <div className="space-y-4">
      <Button onClick={run} disabled={running} className="min-h-11 px-5">
        {running ? "Running…" : "Run all checks"}
      </Button>
      {verdict && (
        <p data-testid="verdict" className="text-lg font-semibold">
          {verdict}
        </p>
      )}
      <ul className="space-y-2" data-testid="checks">
        {results.map((r) => (
          <li
            key={r.id}
            data-testid={`check-${r.id}`}
            data-ok={r.ok}
            className="border-border rounded-md border p-3 text-sm"
          >
            <p className="font-medium">
              {`${r.ok ? "PASS" : "FAIL"} · ${r.title}`}
            </p>
            <pre className="text-muted-foreground mt-1 break-words whitespace-pre-wrap">
              {r.detail}
            </pre>
          </li>
        ))}
      </ul>
      {report && (
        <textarea
          readOnly
          value={report}
          rows={10}
          aria-label="Report JSON"
          className="border-border bg-muted w-full rounded-md border p-2 font-mono text-xs"
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
}
