import type { Locale } from "next-intl";
import { HARNESS_SOURCE } from "./harness-source";
import { SQL_RUNTIME_SOURCE } from "./sql-runtime-source";

/**
 * Everything goes into one classic script: harness → student's code → tests. They share one scope,
 * so the tests see `const` and `function` of the student. If the code throws at the top level, the
 * rest of the script does not run; the `error` listener reports it with the output printed so far.
 * The global scope is `this`, not `self`: a student may well write `const self = …`.
 */
function prelude(locale: Locale): string {
  return `${HARNESS_SOURCE}
(function (scope) {
  var post = scope.postMessage.bind(scope);
  var harness = createHarness({ locale: ${JSON.stringify(locale)} });
  harness.install(scope);
  function crash(error, line) {
    post({ type: 'crash', failure: harness.describeError(error), line: line, output: harness.output() });
  }
  scope.addEventListener('error', function (event) {
    event.preventDefault();
    crash(event.error, event.lineno);
  });
  Object.defineProperty(scope, '__crash', { value: crash });
  Object.defineProperty(scope, '__runTests', {
    value: function () {
      harness.run().then(function (result) {
        post({ type: 'done', results: result.results, output: result.output });
      });
    },
  });
})(this);
`;
}

export type WorkerScript = {
  source: string;
  /** Line of the script → line of the student's code; null when it is outside of it. */
  toStudentLine: (line: number) => number | null;
  /** The same for syntax errors: a missing bracket is noticed only later, in the tests. */
  toSyntaxErrorLine: (line: number) => number;
};

export function buildWorkerScript(
  code: string,
  tests: string,
  locale: Locale,
): WorkerScript {
  const start = prelude(locale);
  const offset = start.split("\n").length - 1;
  const lines = code.split("\n").length;
  return {
    source: `${start}${code}\n;\n${tests}\n;__runTests();`,
    toStudentLine: (line) =>
      line > offset && line <= offset + lines ? line - offset : null,
    toSyntaxErrorLine: (line) => Math.min(Math.max(line - offset, 1), lines),
  };
}

/**
 * SQL exercises: harness → SQLite → sql-runtime → tests. The student's query is a string here, it is
 * never executed as JavaScript. The worker waits for one message, the bytes of SQLite.
 */
export function buildSqlWorkerScript(
  query: string,
  tests: string,
  locale: Locale,
  glue: string,
): WorkerScript {
  return {
    source: `${prelude(locale)}${glue}
;
${SQL_RUNTIME_SOURCE}
function __tests() {
${tests}
}
this.onmessage = function (event) {
  initSqlJs({ wasmBinary: event.data })
    .then(function (SQL) {
      var runtime = createSqlRuntime({ SQL: SQL, code: ${JSON.stringify(query)} });
      runtime.install(globalThis);
      __tests();
      runtime.print();
      __runTests();
    })
    .catch(function (error) { __crash(error, 0); });
};`,
    // SQLite reports no line numbers, and the only JavaScript here is the author's.
    toStudentLine: () => null,
    toSyntaxErrorLine: () => 1,
  };
}
