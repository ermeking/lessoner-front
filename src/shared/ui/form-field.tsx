"use client";

import { useTranslations } from "next-intl";
import { useId, type ComponentProps } from "react";
import {
  type FieldValues,
  type Path,
  type UseFormReturn,
} from "react-hook-form";
import { isApiError } from "@/lib/api/errors";
import { Input } from "./input";

type RuleKey =
  | "required"
  | "isEmail"
  | "minLength"
  | "maxLength"
  | "slug"
  | "unique"
  | "zeroForFree"
  | "positiveForPaid"
  | "invalid";

/**
 * One key for the same problem found by zod in the browser (`too_small`) and by the API (`minLength`).
 * The texts are `errors.validation.<key>`.
 */
export function ruleKey(
  type: string,
  isEmpty: boolean,
  format?: "slug",
): RuleKey {
  if (isEmpty && !type.endsWith("Paid")) return "required";
  switch (type) {
    // The only two formats in the forms are emails and slugs.
    case "invalid_format":
      return format === "slug" ? "slug" : "isEmail";
    case "isEmail":
      return "isEmail";
    case "matches":
      return "slug";
    case "unique":
    case "zeroForFree":
    case "positiveForPaid":
      return type;
    case "too_small":
    case "minLength":
      return "minLength";
    case "too_big":
    case "maxLength":
      return "maxLength";
    default:
      return "invalid";
  }
}

/** Puts the `details` of a VALIDATION_ERROR under their fields. False when there is nothing to show there. */
export function applyServerErrors<T extends FieldValues, C, O>(
  form: UseFormReturn<T, C, O>,
  error: unknown,
): boolean {
  if (!isApiError(error) || error.code !== "VALIDATION_ERROR") return false;
  const known = (error.details ?? []).filter(
    (detail) => detail.field in form.getValues(),
  );
  for (const { field, rule } of known) {
    form.setError(field as Path<T>, { type: rule });
  }
  return known.length > 0;
}

export function FieldErrorText({
  id,
  error,
  value,
  min,
  max,
  format,
}: {
  id?: string;
  error: { type?: string } | undefined;
  value: unknown;
  min?: number;
  max?: number;
  format?: "slug";
}) {
  const t = useTranslations("errors.validation");
  if (!error) return null;
  return (
    <p id={id} role="alert" className="text-destructive text-sm">
      {t(
        ruleKey(error.type ?? "", value === "" || value === undefined, format),
        {
          min: min ?? 1,
          max: max ?? 0,
        },
      )}
    </p>
  );
}

/** Label, input and the error under it, connected to a react-hook-form field. */
export function FormField<T extends FieldValues, C, O>({
  form,
  name,
  label,
  hint,
  min,
  max,
  format,
  ...input
}: {
  form: UseFormReturn<T, C, O>;
  name: Path<T>;
  label: string;
  hint?: string;
  min?: number;
  max?: number;
  format?: "slug";
} & Omit<ComponentProps<"input">, "name" | "form" | "min" | "max">) {
  const id = useId();
  const { error } = form.getFieldState(name, form.formState);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        {...input}
        {...form.register(name)}
      />
      {error ? (
        <FieldErrorText
          id={`${id}-error`}
          error={error}
          value={form.getValues(name)}
          min={min}
          max={max}
          format={format}
        />
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-muted-foreground text-sm">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
