import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { RuntimeKey } from "@/gen/types";
import type { RunResult, TestFailure } from "@/features/runner/types";
import { cn } from "@/shared/lib/utils";
import { failureMessage } from "./failure-message";

/** What the last run gave: the verdict, the tests one by one, errors and the console. */
export function ResultsPanel({
  result,
  runtime = "JS",
}: {
  result: RunResult;
  runtime?: RuntimeKey;
}) {
  const t = useTranslations("exercise");
  const passedCount = result.results.filter((test) => test.passed).length;
  const passed = result.status === "passed";
  const isText = runtime === "TEXT";
  // The right answers of a text exercise are already marked in its fields.
  const tests = isText
    ? result.results.filter((test) => !test.passed)
    : result.results;

  return (
    <div
      className="space-y-4"
      data-testid="results"
      data-status={result.status}
    >
      <p
        className={cn(
          "text-lg font-semibold",
          passed ? "text-success" : "text-foreground",
        )}
      >
        {passed
          ? t(isText ? "textPassed" : "passed")
          : result.results.length > 0
            ? t(isText ? "textScore" : "testsPassed", {
                passed: passedCount,
                total: result.results.length,
              })
            : t("failed")}
      </p>

      {result.status === "timeout" && <p>{t("timeout")}</p>}

      {result.syntaxError && (
        <ErrorBlock
          title={t("syntaxError", { line: result.syntaxError.line })}
          text={result.syntaxError.message}
        />
      )}

      {result.error && (
        <ErrorBlock
          title={
            result.error.line === null
              ? t("runtimeError")
              : t("runtimeErrorLine", { line: result.error.line })
          }
          text={<FailureText failure={result.error.failure} />}
        />
      )}

      {tests.length > 0 && (
        <ul className="space-y-3">
          {tests.map((test, index) => (
            <li key={index} className="flex gap-2" data-passed={test.passed}>
              {test.passed ? (
                <Check
                  className="text-success mt-0.5 size-5 shrink-0"
                  aria-label={t("testPassed")}
                />
              ) : (
                <X
                  className="text-destructive mt-0.5 size-5 shrink-0"
                  aria-label={t("testFailed")}
                />
              )}
              <div className="min-w-0">
                <p>{test.name}</p>
                {test.failure && (
                  <p
                    className={cn(
                      "text-muted-foreground text-sm break-words whitespace-pre-wrap",
                      !isText && "font-mono",
                    )}
                  >
                    <FailureText failure={test.failure} />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {result.output.length > 0 && (
        <div>
          <h4 className="text-muted-foreground mb-1 text-sm font-medium">
            {t("console")}
          </h4>
          <pre
            tabIndex={0}
            className={cn(
              "bg-muted max-h-64 overflow-auto rounded-lg p-3 font-mono text-sm",
              // A result of a query is a table: it scrolls sideways instead of breaking its lines.
              runtime === "SQL"
                ? "whitespace-pre"
                : "break-words whitespace-pre-wrap",
            )}
          >
            {result.output.map((entry, index) => (
              <span
                key={index}
                className={cn(
                  "block min-h-5",
                  entry.level === "error" && "text-destructive",
                )}
              >
                {entry.text}
              </span>
            ))}
          </pre>
        </div>
      )}
    </div>
  );
}

function ErrorBlock({ title, text }: { title: string; text: React.ReactNode }) {
  return (
    <div className="bg-destructive/10 rounded-lg p-3">
      <p className="font-medium">{title}</p>
      <p className="font-mono text-sm break-words">{text}</p>
    </div>
  );
}

function FailureText({ failure }: { failure: TestFailure }) {
  const t = useTranslations("exercise");
  const message = failureMessage(failure);
  return "text" in message ? message.text : t(message.key, message.values);
}
