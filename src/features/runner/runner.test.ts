import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { HARNESS_SOURCE, HARNESS_VERSION } from "./harness-source";
import { parseSandboxMessage } from "./messages";
import {
  PYTHON_HARNESS_SOURCE,
  PYTHON_HARNESS_VERSION,
} from "./python-harness-source";
import { SQL_RUNTIME_SOURCE, SQL_RUNTIME_VERSION } from "./sql-runtime-source";
import {
  TEXT_RUNTIME_SOURCE,
  TEXT_RUNTIME_VERSION,
} from "./text-runtime-source";
import {
  buildPythonWorkerScript,
  buildSqlWorkerScript,
  buildTextWorkerScript,
  buildWorkerScript,
  PYODIDE_INFO,
} from "./worker-script";

describe("harness copy", () => {
  it("the string sent into the sandbox is harness.js itself", () => {
    const file = readFileSync(path.join(__dirname, "harness.js"), "utf8");
    expect(HARNESS_SOURCE).toBe(file);
    expect(file).toContain(`HARNESS_VERSION = '${HARNESS_VERSION}'`);
  });

  it("the same for sql-runtime.js", () => {
    const file = readFileSync(path.join(__dirname, "sql-runtime.js"), "utf8");
    expect(SQL_RUNTIME_SOURCE).toBe(file);
    expect(file).toContain(`SQL_RUNTIME_VERSION = '${SQL_RUNTIME_VERSION}'`);
  });
});

describe("text exercises", () => {
  it("the runtime in the sandbox is text-runtime.js itself", () => {
    const file = readFileSync(path.join(__dirname, "text-runtime.js"), "utf8");
    expect(TEXT_RUNTIME_SOURCE).toBe(file);
    expect(file).toContain(`TEXT_RUNTIME_VERSION = '${TEXT_RUNTIME_VERSION}'`);
  });

  it("the sheet stays a string, whatever is in it", () => {
    const sheet = "{'); hacked = true; `${1}` \" \n */ \\ \u2028}";
    const { source } = buildTextWorkerScript(sheet, "answers([])", "ru");
    expect(source).toContain(`code: ${JSON.stringify(sheet)},`);
    expect(() => new vm.Script(source)).not.toThrow();
  });
});

describe("Python", () => {
  it("the harness in the sandbox is python_harness.py itself", () => {
    const file = readFileSync(
      path.join(__dirname, "python_harness.py"),
      "utf8",
    );
    expect(PYTHON_HARNESS_SOURCE).toBe(file);
    expect(file).toContain(`HARNESS_VERSION = '${PYTHON_HARNESS_VERSION}'`);
  });

  // Fails after an update of Pyodide if its files are built in another way.
  it("the installed Pyodide fits into one script without imports of files", () => {
    const read = (name: string) =>
      readFileSync(path.join("node_modules/pyodide", name), "utf8");
    const script = buildPythonWorkerScript(
      read("pyodide.mjs"),
      read("pyodide.asm.mjs"),
    );
    // A classic script: `export` and `import.meta` would be syntax errors.
    expect(() => new vm.Script(script)).not.toThrow();
    const lock = JSON.parse(read("pyodide-lock.json")) as { info: unknown };
    expect(lock.info).toEqual(PYODIDE_INFO);
    expect(() => buildPythonWorkerScript("", "")).toThrow(/Pyodide/);
  });
});

describe("buildSqlWorkerScript", () => {
  it("the query stays a string, whatever is in it", () => {
    const query = "'); hacked = true; `${1}` \" \n */ \\ \u2028";
    const { source } = buildSqlWorkerScript(query, "database('')", "ru", "");
    expect(source).toContain(`code: ${JSON.stringify(query)} }`);
    expect(() => new vm.Script(source)).not.toThrow();
  });
});

describe("buildWorkerScript", () => {
  const CODE = "const a = 1;\nconst b = 2;";

  it("maps lines of the script to lines of the student's code", () => {
    const script = buildWorkerScript(CODE, "// tests", "ru");
    const lines = script.source.split("\n");
    const second = lines.indexOf("const b = 2;") + 1;
    expect(script.toStudentLine(second)).toBe(2);
    expect(script.toStudentLine(second - 1)).toBe(1);
    expect(script.toStudentLine(second - 2)).toBeNull();
    expect(script.toStudentLine(second + 1)).toBeNull();
  });

  it("a syntax error noticed after the code points to its last line", () => {
    const script = buildWorkerScript(CODE, "// tests", "ru");
    expect(script.toSyntaxErrorLine(100_000)).toBe(2);
    expect(script.toSyntaxErrorLine(1)).toBe(1);
  });

  it("the script is valid JavaScript", () => {
    const { source } = buildWorkerScript(
      CODE,
      "test({ ru: 't' }, () => {})",
      "en",
    );
    expect(() => new vm.Script(source)).not.toThrow();
  });
});

describe("parseSandboxMessage", () => {
  it.each([
    null,
    "done",
    {},
    { type: "other" },
    { type: "done" },
    { type: "done", results: "x" },
  ])("ignores %j", (data) => {
    expect(parseSandboxMessage(data)).toBeNull();
  });

  it("keeps known fields only and fixes wrong types", () => {
    expect(
      parseSandboxMessage({
        type: "done",
        extra: 1,
        results: [
          { name: "a", passed: true, failure: { type: "error" }, html: "<b>" },
          { name: 5, passed: "yes" },
          {
            name: "c",
            passed: false,
            failure: {
              type: "assertion",
              matcher: "toBe",
              not: false,
              received: "4",
              expected: "5",
            },
          },
          null,
        ],
        output: [{ level: "log", text: "x" }, { level: "evil", text: {} }, 7],
      }),
    ).toEqual({
      type: "done",
      results: [
        { name: "a", passed: true },
        {
          name: "",
          passed: false,
          failure: { type: "error", name: "Error", message: "" },
        },
        {
          name: "c",
          passed: false,
          failure: {
            type: "assertion",
            matcher: "toBe",
            not: false,
            received: "4",
            expected: "5",
          },
        },
      ],
      output: [
        { level: "log", text: "x" },
        { level: "log", text: "" },
      ],
    });
  });
});
