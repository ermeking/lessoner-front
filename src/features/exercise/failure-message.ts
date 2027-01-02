import type { TestFailure } from "@/features/runner/types";

const MATCHERS = [
  "toBe",
  "toEqual",
  "toBeTruthy",
  "toBeFalsy",
  "toContain",
  "toThrow",
  "toBeCloseTo",
] as const;

type Matcher = (typeof MATCHERS)[number];
export type FailureMessage =
  | { key: `failure.${Matcher}` | `failure.not.${Matcher}`; values: Values }
  | { key: "failure.unknown"; values: Values }
  | { key: "failure.wrongAnswer" | "failure.noAnswer"; values: Values }
  /** The browser's own text (`ReferenceError: x is not defined`): always in English. */
  | { text: string };
type Values = { expected: string; received: string };

/** The harness reports data; this picks the sentence for it in the `exercise` namespace. */
export function failureMessage(failure: TestFailure): FailureMessage {
  if (failure.type === "error") {
    // Text exercises (text-runtime.js): the message is a note of the author, if there is one.
    const isWrong = failure.name === "WrongAnswer";
    if (isWrong && failure.message) return { text: failure.message };
    if (isWrong || failure.name === "NoAnswer") {
      return {
        key: isWrong ? "failure.wrongAnswer" : "failure.noAnswer",
        values: { expected: "", received: "" },
      };
    }
    return { text: `${failure.name}: ${failure.message}` };
  }
  const values = {
    expected: failure.expected ?? "",
    received: failure.received,
  };
  const matcher = MATCHERS.find((name) => name === failure.matcher);
  if (!matcher) return { key: "failure.unknown", values };
  return {
    key: failure.not ? `failure.not.${matcher}` : `failure.${matcher}`,
    values,
  };
}
