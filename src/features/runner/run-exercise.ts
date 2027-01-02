import { parseSandboxMessage } from "./messages";
import { RunnerError, type RunOptions, type RunResult } from "./types";
import { loadPython } from "./python";
import { loadSqlite } from "./sqlite";
import {
  buildSqlWorkerScript,
  buildTextWorkerScript,
  buildWorkerScript,
  type WorkerScript,
} from "./worker-script";

// The isolation scheme and why it is like this: docs/runner-spike.md.
//
//   page ── postMessage ──> sandboxed iframe (srcdoc, sandbox="allow-scripts", opaque origin)
//                              └── Web Worker from a Blob (the student's code runs here)

export const TIME_LIMIT_MS = 3000;
const BOOT_LIMIT_MS = 10_000;
/** Python starts in 1–3 seconds on a computer and longer on a phone. */
const PYTHON_BOOT_LIMIT_MS = 60_000;

/** Relay inside the iframe: page <-> worker. It only forwards, it never evaluates anything. */
const IFRAME_SCRIPT = `(function () {
  var page = window.parent;
  var worker = null;
  window.addEventListener('message', function (event) {
    if (event.source !== page) return;
    var data = event.data;
    if (data && data.type === 'input' && worker) worker.postMessage(data.input);
    if (!data || data.type !== 'run' || typeof data.script !== 'string' || worker) return;
    try {
      worker = new Worker(URL.createObjectURL(new Blob([data.script], { type: 'text/javascript' })));
    } catch (error) {
      page.postMessage({ type: 'fatal', message: String(error) }, '*');
      return;
    }
    if (data.binary) worker.postMessage(data.binary);
    worker.onmessage = function (e) { page.postMessage(e.data, '*'); };
    worker.onerror = function (e) {
      e.preventDefault();
      page.postMessage({ type: 'workerError', message: String(e.message), line: e.lineno }, '*');
    };
  });
  page.postMessage({ type: 'ready' }, '*');
})();`;

// No network from the sandbox at all: the student's code can neither call the API nor send data out.
const CSP =
  "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'";

function buildSrcdoc(csp: boolean): string {
  const meta = csp
    ? `<meta http-equiv="Content-Security-Policy" content="${CSP}">`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8">${meta}</head><body><script>${IFRAME_SCRIPT}</script></body></html>`;
}

/** For the isolation self-check only (`self-check.ts`). */
export type SandboxHooks = {
  /** `false` turns the CSP off to test the other layers on their own. */
  csp?: boolean;
  onReady?: (iframe: HTMLIFrameElement) => void;
};

/**
 * Runs the student's code with the tests in a new sandbox, which is destroyed afterwards.
 * Rejects with RunnerError only when the sandbox itself does not work.
 */
export function runExercise(options: RunOptions): Promise<RunResult> {
  return runInSandbox(options);
}

export async function runInSandbox(
  { code, tests, locale, runtime = "JS" }: RunOptions,
  hooks: SandboxHooks = {},
): Promise<RunResult> {
  // The editor may give Windows line endings; the browser counts lines the same way either way.
  const source = code.replaceAll("\r\n", "\n");
  if (runtime === "JS") {
    return startSandbox(buildWorkerScript(source, tests, locale), hooks);
  }
  if (runtime === "PYTHON") {
    return runPython({ code: source, tests, locale }, hooks);
  }
  if (runtime === "TEXT") {
    return startSandbox(buildTextWorkerScript(source, tests, locale), hooks);
  }
  // Loaded before the sandbox starts, so a slow connection does not eat the time limit.
  const { glue, wasm } = await loadSqlite();
  return startSandbox(
    buildSqlWorkerScript(source, tests, locale, glue),
    hooks,
    wasm,
  );
}

type PythonInput = Pick<RunOptions, "code" | "tests" | "locale">;
type PythonSandbox = {
  send: (input: PythonInput) => void;
  result: Promise<RunResult>;
  discard: () => void;
};

/** Started in advance: it has not seen any code yet, so every run still gets a new environment. */
let spare: Promise<PythonSandbox> | undefined;

async function startPython(hooks: SandboxHooks): Promise<PythonSandbox> {
  const { script, binary } = await loadPython();
  let send!: PythonSandbox["send"];
  const input = new Promise<PythonInput>((resolve) => (send = resolve));
  const abort = new AbortController();
  const result = startSandbox(
    // Python reports lines of the student's code itself.
    {
      source: script,
      toStudentLine: (line) => line || null,
      toSyntaxErrorLine: (line) => line,
    },
    hooks,
    binary,
    { input, signal: abort.signal },
  );
  return { send, result, discard: () => abort.abort() };
}

/** Starts Python before the student presses the button. Safe to call many times. */
export function warmUpPython() {
  if (spare) return;
  const sandbox = startPython({});
  spare = sandbox;
  // It did not start: the next run tries again and reports the problem.
  sandbox
    .then(({ result }) => result)
    .catch(() => {
      if (spare === sandbox) spare = undefined;
    });
}

/** An idle Python takes tens of megabytes of memory: called when the student leaves the exercise. */
export function releasePython() {
  spare?.then(({ discard }) => discard()).catch(() => {});
  spare = undefined;
}

async function runPython(input: PythonInput, hooks: SandboxHooks) {
  // The self-check passes hooks and needs a sandbox of its own.
  const isPlain = Object.keys(hooks).length === 0;
  const ready = isPlain ? spare : undefined;
  if (ready) spare = undefined;
  const sandbox = await (ready ?? startPython(hooks));
  sandbox.send(input);
  return sandbox.result;
}

function startSandbox(
  script: WorkerScript,
  { csp = true, onReady }: SandboxHooks,
  binary?: unknown,
  /** For a worker that starts first and gets the code later. */
  later?: { input: Promise<PythonInput>; signal: AbortSignal },
): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.setAttribute("aria-hidden", "true");
    iframe.tabIndex = -1;
    iframe.style.cssText =
      "position:absolute;width:0;height:0;border:0;visibility:hidden";
    iframe.srcdoc = buildSrcdoc(csp);

    let started = false;
    let loaded = false;
    let timer = setTimeout(
      () => fail("The sandbox did not start"),
      BOOT_LIMIT_MS,
    );

    function cleanUp() {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      iframe.remove(); // kills the worker too, even inside an endless loop
    }
    function finish(result: Partial<RunResult> & Pick<RunResult, "status">) {
      cleanUp();
      resolve({ results: [], output: [], ...result });
    }
    function fail(message: string) {
      cleanUp();
      reject(new RunnerError(message));
    }

    /** From here on the student's code is running. */
    function startClock() {
      clearTimeout(timer);
      timer = setTimeout(() => finish({ status: "timeout" }), TIME_LIMIT_MS);
    }
    function post(message: Record<string, unknown>) {
      // The origin of the sandbox is opaque, so "*" is the only possible target.
      iframe.contentWindow?.postMessage(message, "*");
    }

    function onMessage(event: MessageEvent) {
      if (event.source !== iframe.contentWindow) return; // only our own sandbox
      const message = parseSandboxMessage(event.data);
      if (!message) return;

      switch (message.type) {
        case "ready":
          if (started) return;
          started = true;
          clearTimeout(timer);
          onReady?.(iframe);
          if (later) {
            timer = setTimeout(
              () => fail("Python did not start"),
              PYTHON_BOOT_LIMIT_MS,
            );
          } else {
            startClock();
          }
          post({
            type: "run",
            script: script.source,
            binary,
          });
          return;
        case "loaded":
          if (loaded || !later) return;
          loaded = true;
          clearTimeout(timer);
          void later.input.then((input) => {
            if (later.signal.aborted) return;
            startClock();
            post({ type: "input", input });
          });
          return;
        case "done": {
          const { results, output } = message;
          const passed =
            results.length > 0 && results.every((result) => result.passed);
          finish({ status: passed ? "passed" : "failed", results, output });
          return;
        }
        case "crash":
          finish({
            status: "failed",
            output: message.output,
            error: {
              line: script.toStudentLine(message.line),
              failure: message.failure,
            },
          });
          return;
        case "workerError":
          // No line means that the worker itself was not allowed to start.
          if (message.line === 0) {
            fail(message.message);
            return;
          }
          if (!message.message.includes("SyntaxError")) {
            // The code broke the harness, e.g. with `const Promise = …`.
            finish({
              status: "failed",
              error: {
                line: script.toStudentLine(message.line),
                failure: {
                  type: "error",
                  name: "Error",
                  message: message.message,
                },
              },
            });
            return;
          }
          finish({
            status: "syntaxError",
            syntaxError: {
              line: script.toSyntaxErrorLine(message.line),
              message: message.message.replace(
                /^(?:Uncaught )?SyntaxError: /,
                "",
              ),
            },
          });
          return;
        case "syntaxError":
          finish({
            status: "syntaxError",
            syntaxError: {
              line: script.toSyntaxErrorLine(message.line),
              message: message.message,
            },
          });
          return;
        case "fatal":
          fail(message.message);
      }
    }

    later?.signal.addEventListener("abort", () => fail("Not needed"));
    window.addEventListener("message", onMessage);
    document.body.appendChild(iframe);
  });
}
