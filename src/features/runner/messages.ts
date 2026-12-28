import type { OutputEntry, TestFailure, TestResult } from "./types";

export type SandboxMessage =
  | { type: "ready" }
  /** Python has started and waits for the code. */
  | { type: "loaded" }
  | { type: "fatal"; message: string }
  /** The worker script did not even start: a syntax error. */
  | { type: "workerError"; message: string; line: number }
  /** Python found it itself, `line` is already the student's. */
  | { type: "syntaxError"; message: string; line: number }
  | {
      type: "crash";
      failure: TestFailure;
      line: number;
      output: OutputEntry[];
    }
  | { type: "done"; results: TestResult[]; output: OutputEntry[] };

const LEVELS = ["log", "info", "debug", "warn", "error"] as const;
const MAX_TEXT = 10_100;
const MAX_ENTRIES = 1000;
const MAX_RESULTS = 200;

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null;

const text = (value: unknown): string =>
  typeof value === "string" ? value.slice(0, MAX_TEXT) : "";

function parseOutput(value: unknown): OutputEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, MAX_ENTRIES)
    .filter(isObject)
    .map((entry) => ({
      level: LEVELS.find((level) => level === entry.level) ?? "log",
      text: text(entry.text),
    }));
}

function parseFailure(value: unknown): TestFailure {
  const failure = isObject(value) ? value : {};
  if (failure.type === "assertion") {
    return {
      type: "assertion",
      matcher: text(failure.matcher),
      not: failure.not === true,
      received: text(failure.received),
      ...(typeof failure.expected === "string"
        ? { expected: text(failure.expected) }
        : {}),
    };
  }
  return {
    type: "error",
    name: text(failure.name) || "Error",
    message: text(failure.message),
  };
}

function parseResult(value: Fields): TestResult {
  const passed = value.passed === true;
  return {
    name: text(value.name),
    passed,
    ...(passed ? {} : { failure: parseFailure(value.failure) }),
  };
}

/** Everything that comes out of the sandbox is untrusted: only known fields of known types pass. */
export function parseSandboxMessage(data: unknown): SandboxMessage | null {
  if (!isObject(data)) return null;
  const line = typeof data.line === "number" ? data.line : 0;
  switch (data.type) {
    case "ready":
      return { type: "ready" };
    case "loaded":
      return { type: "loaded" };
    case "fatal":
      return { type: "fatal", message: text(data.message) };
    case "workerError":
      return { type: "workerError", message: text(data.message), line };
    case "syntaxError":
      return { type: "syntaxError", message: text(data.message), line };
    case "crash":
      return {
        type: "crash",
        failure: parseFailure(data.failure),
        line,
        output: parseOutput(data.output),
      };
    case "done":
      if (!Array.isArray(data.results)) return null;
      return {
        type: "done",
        results: data.results
          .slice(0, MAX_RESULTS)
          .filter(isObject)
          .map(parseResult),
        output: parseOutput(data.output),
      };
    default:
      return null;
  }
}
