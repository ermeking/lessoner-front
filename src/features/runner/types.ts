import type { Locale } from "next-intl";
import type { RuntimeKey } from "@/gen/types";

/** Why a test failed. Data, not a sentence: the interface builds the text in its own language. */
export type TestFailure =
  | {
      type: "assertion";
      matcher: string;
      not: boolean;
      received: string;
      expected?: string;
    }
  | { type: "error"; name: string; message: string };

export type TestResult = {
  name: string;
  passed: boolean;
  failure?: TestFailure;
};

export type OutputEntry = {
  level: "log" | "info" | "debug" | "warn" | "error";
  text: string;
};

export type RunResult = {
  status: "passed" | "failed" | "syntaxError" | "timeout";
  results: TestResult[];
  /** What the code printed. Empty after a timeout: the sandbox is destroyed with everything in it. */
  output: OutputEntry[];
  /** With `syntaxError`: the line in the student's code. */
  syntaxError?: { line: number; message: string };
  /** With `failed`: the code threw before the tests started. `line` is null if it is not in the student's code. */
  error?: { line: number | null; failure: TestFailure };
};

export type RunOptions = {
  code: string;
  tests: string;
  locale: Locale;
  /** JavaScript by default. */
  runtime?: RuntimeKey;
};

/** The sandbox itself did not work (an old browser, a strict CSP). It says nothing about the code. */
export class RunnerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RunnerError";
  }
}
