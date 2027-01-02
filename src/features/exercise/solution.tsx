"use client";

import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useLearningGetSolution } from "@/gen/hooks";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import { parseSheet } from "./text-sheet";

/** `isOpen` follows docs/DOMAIN-SHARED.md, section 5.3, item 5; the API checks it again. */
export function Solution({
  exerciseId,
  isOpen,
  isText = false,
}: {
  exerciseId: string;
  /** A sheet with answers in braces, not code. */
  isText?: boolean;
  isOpen: boolean;
}) {
  const t = useTranslations("exercise");
  const errorMessage = useApiErrorMessage();
  const [shown, setShown] = useState(false);
  const solution = useLearningGetSolution(
    { path: { id: exerciseId } },
    { query: { enabled: shown, staleTime: Infinity } },
  );

  if (!shown || solution.isError) {
    return (
      <div className="space-y-2">
        <Button
          variant="ghost"
          className="min-h-11 px-3 text-base"
          disabled={!isOpen}
          onClick={() => (shown ? void solution.refetch() : setShown(true))}
        >
          <Eye aria-hidden />
          {t("showSolution")}
        </Button>
        {!isOpen && (
          <p className="text-muted-foreground px-3 text-sm">
            {t("solutionLocked")}
          </p>
        )}
        {solution.isError && (
          <p role="alert" className="px-3 text-sm">
            {errorMessage(solution.error)}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="border-border space-y-2 rounded-lg border px-4 py-3">
      <h4 className="text-muted-foreground text-sm font-medium">
        {t("solutionTitle")}
      </h4>
      {solution.isPending ? (
        <div className="bg-muted h-16 animate-pulse rounded" aria-hidden />
      ) : isText ? (
        <div className="space-y-1 text-base leading-7">
          {parseSheet(solution.data.solution).map((parts, line) => (
            <p key={line}>
              {parts.map((part, index) =>
                part.type === "blank" ? (
                  <strong key={index}>{part.value}</strong>
                ) : part.type === "text" ? (
                  <span key={index}>{part.text}</span>
                ) : null,
              )}
            </p>
          ))}
        </div>
      ) : (
        <pre
          tabIndex={0}
          className="overflow-x-auto font-mono text-sm leading-6"
        >
          {solution.data.solution}
        </pre>
      )}
    </div>
  );
}
