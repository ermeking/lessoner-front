"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { ListenButton } from "@/features/speech/listen-button";
import type { TestResult } from "@/features/runner/types";
import { cn } from "@/shared/lib/utils";
import { fieldClass } from "@/shared/ui/input";
import { fillBlank, parseSheet, type SheetPart } from "./text-sheet";

/** The sheet with fields instead of an editor. After a check every field shows its own result. */
export function TextSheetForm({
  sheet,
  label,
  results,
  onChange,
  onSubmit,
}: {
  sheet: string;
  label: string;
  results?: TestResult[];
  onChange: (sheet: string) => void;
  onSubmit: () => void;
}) {
  const t = useTranslations("exercise");
  const lines = useMemo(() => parseSheet(sheet), [sheet]);

  function field(part: Extract<SheetPart, { type: "blank" }>) {
    const passed = results?.[part.index]?.passed;
    const props = {
      value: part.value,
      "aria-label": t("blankLabel", { number: part.index + 1 }),
      "aria-invalid": passed === false || undefined,
      onChange: (event: { target: { value: string } }) =>
        onChange(fillBlank(sheet, part.index, event.target.value)),
    };
    const state = cn(passed && "border-success");
    if (part.choices) {
      return (
        <select
          {...props}
          className={cn(fieldClass, "inline-block w-auto max-w-full", state)}
        >
          <option value="">{t("choose", { number: part.index + 1 })}</option>
          {part.choices.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </select>
      );
    }
    return (
      <input
        {...props}
        type="text"
        // Hints refer to the answers by these numbers.
        placeholder={String(part.index + 1)}
        lang="en"
        // The keyboard of a phone must not solve the exercise.
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        className={cn(
          fieldClass,
          "inline-block",
          !part.wide && "w-auto",
          state,
        )}
        style={
          part.wide
            ? undefined
            : {
                width: `calc(${Math.max(part.value.length, 8)}ch + 2rem)`,
                maxWidth: "100%",
              }
        }
      />
    );
  }

  return (
    <form
      aria-label={label}
      className="border-border space-y-3 rounded-lg border p-4 text-base leading-8"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {lines.map((parts, line) =>
        parts.length === 0 ? null : (
          <div key={line} className="break-words">
            {parts.map((part, index) => {
              if (part.type === "text") {
                const Tag = part.bold ? "strong" : "span";
                return <Tag key={index}>{part.text}</Tag>;
              }
              if (part.type === "audio")
                return <ListenButton key={index} phrase={part.phrase} />;
              return <span key={index}>{field(part)}</span>;
            })}
          </div>
        ),
      )}
      {/* Enter in a field checks the sheet; the visible button is under it. */}
      <button type="submit" className="hidden" tabIndex={-1} aria-hidden />
    </form>
  );
}
