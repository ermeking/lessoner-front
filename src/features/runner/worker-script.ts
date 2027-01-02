import type { Locale } from "next-intl";
import { HARNESS_SOURCE } from "./harness-source";
import { PYTHON_HARNESS_SOURCE } from "./python-harness-source";
import { SQL_RUNTIME_SOURCE } from "./sql-runtime-source";
import { TEXT_RUNTIME_SOURCE } from "./text-runtime-source";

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

/** Text exercises: harness → text-runtime → tests. The student's sheet is a string here too. */
export function buildTextWorkerScript(
  sheet: string,
  tests: string,
  locale: Locale,
): WorkerScript {
  return {
    source: `${prelude(locale)}${TEXT_RUNTIME_SOURCE}
createTextRuntime({ code: ${JSON.stringify(sheet)}, locale: ${JSON.stringify(locale)}, test: test }).install(this);
${tests}
;__runTests();`,
    // The only JavaScript here is the author's.
    toStudentLine: () => null,
    toSyntaxErrorLine: () => 1,
  };
}

/** `info` of pyodide-lock.json, checked by a test. No packages: the sandbox could not load them. */
export const PYODIDE_INFO = {
  abi_version: "2026_0",
  arch: "wasm32",
  platform: "emscripten_5_0_3",
  python: "3.14.2",
};

function cutExport(source: string, pattern: RegExp, replacement: string) {
  if (!pattern.test(source)) throw new Error("Unknown build of Pyodide");
  return source.replace(pattern, replacement);
}

/**
 * Python: the same script for every exercise. Messages to the worker: 1) the files of Python,
 * 2) `{ code, tests, locale }`. Between them it reports `loaded`, so that Python can be started in
 * advance and its start does not count towards the time limit.
 *
 * Pyodide is published as ES modules, but browsers do not start a module worker from a Blob inside a
 * sandboxed iframe, and imports would need a weaker CSP. So both files become one classic script:
 * nothing in them depends on being a module except the syntax that is replaced here.
 */
export function buildPythonWorkerScript(loader: string, module: string) {
  return `self.importScripts = undefined; // by this Pyodide recognises a classic worker and refuses it
const loadPyodide = (() => {
${cutExport(loader, /export\{(\w+) as loadPyodide,.*?\};[^]*$/, "return $1;")}
})();
${cutExport(module, /export default _createPyodideModule;\s*$/, "").replaceAll("import.meta.url", "self.location.href")}
const post = self.postMessage.bind(self);

async function start({ engine, library }) {
  const fetch = self.fetch;
  self.fetch = async (url) => {
    const isEngine = String(url).endsWith('.wasm');
    const type = isEngine ? 'application/wasm' : 'application/zip';
    return new Response(isEngine ? engine : library, { headers: { 'Content-Type': type } });
  };
  const python = await loadPyodide({
    indexURL: 'https://python.invalid/',
    createPyodideModule: _createPyodideModule,
    lockFileContents: { info: ${JSON.stringify(PYODIDE_INFO)}, packages: {} },
  });
  self.fetch = fetch;
  python.runPython(${JSON.stringify(PYTHON_HARNESS_SOURCE)});
  return python.globals.get('run_exercise');
}

function report(result) {
  const { results, output, syntaxError, error } = result;
  if (syntaxError) post({ type: 'syntaxError', ...syntaxError });
  else if (error) post({ type: 'crash', ...error, output });
  else post({ type: 'done', results, output });
}

self.onmessage = async ({ data }) => {
  try {
    const run = await start(data);
    self.onmessage = ({ data: { code, tests, locale } }) => report(JSON.parse(run(code, tests, locale)));
    post({ type: 'loaded' });
  } catch (error) {
    post({ type: 'fatal', message: String(error) });
  }
};
`;
}
