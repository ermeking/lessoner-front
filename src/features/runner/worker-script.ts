import type { Locale } from "next-intl";
import { HARNESS_SOURCE } from "./harness-source";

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
  scope.addEventListener('error', function (event) {
    event.preventDefault();
    post({ type: 'crash', failure: harness.describeError(event.error), line: event.lineno, output: harness.output() });
  });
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
