// WEB-07 spike: prototype of the runner isolation scheme.
//
//   page ── postMessage ──> sandboxed iframe (srcdoc, sandbox="allow-scripts", opaque origin)
//                              └── Web Worker from a Blob (the student's code runs here)
//
// The code runs in a worker, so an endless loop blocks neither the iframe nor the page; after
// the timeout the whole iframe is removed, which kills the worker with it. Not production code:
// WEB-08 builds the real runner on the scheme chosen in docs/runner-spike.md.

export type SpikeStatus =
  "passed" | "failed" | "syntaxError" | "timeout" | "error";

export type SpikeResult = {
  status: SpikeStatus;
  results: { name: string; ok: boolean; error?: string }[];
  output: string[];
  syntaxError?: { line: number; message: string };
  message?: string;
  /** Milliseconds: iframe + worker boot, test run, total. */
  timings: { ready: number; run: number; total: number };
};

export type SpikeOptions = {
  code: string;
  tests: string;
  timeoutMs?: number;
  /** Content-Security-Policy inside the sandbox; `false` only to test the other layers on their own. */
  csp?: boolean;
  /** Lets the self-check look at the iframe element once the sandbox document has started. */
  onReady?: (iframe: HTMLIFrameElement) => void;
};

/** Runs in the worker before the student's code. Kept in one place so the line offset is known. */
const PRELUDE = `(function (g) {
  var out = [];
  var tests = [];
  function fmt(v) {
    if (typeof v === 'string') return v;
    try { var s = JSON.stringify(v); return s === undefined ? String(v) : s; } catch (e) { return String(v); }
  }
  ['log', 'info', 'warn', 'error', 'debug'].forEach(function (level) {
    g.console[level] = function () {
      var text = Array.prototype.map.call(arguments, fmt).join(' ');
      if (out.length < 200) out.push(text.slice(0, 2000));
    };
  });
  g.output = function () { return out.join('\\n'); };
  g.test = function (name, fn) { tests.push({ name: String(name), fn: fn }); };
  g.expect = function (actual) {
    return {
      toBe: function (expected) {
        if (!Object.is(actual, expected)) throw new Error('Expected ' + fmt(actual) + ' to be ' + fmt(expected));
      },
      toContain: function (part) {
        if (actual.indexOf(part) === -1) throw new Error('Expected ' + fmt(actual) + ' to contain ' + fmt(part));
      },
    };
  };
  g.__runTests = async function () {
    var results = [];
    for (var i = 0; i < tests.length; i++) {
      try { await tests[i].fn(); results.push({ name: tests[i].name, ok: true }); }
      catch (e) { results.push({ name: tests[i].name, ok: false, error: String((e && e.message) || e) }); }
    }
    g.postMessage({ type: 'done', results: results, output: out });
  };
})(self);`;

const PRELUDE_LINES = PRELUDE.split("\n").length;

function buildWorkerScript(code: string, tests: string): string {
  return `${PRELUDE}\n${code}\n;\n${tests}\n;__runTests();`;
}

/** Relay inside the iframe: parent <-> worker. It only forwards, it never evaluates anything. */
const IFRAME_SCRIPT = `(function () {
  var parentWin = window.parent;
  var worker = null;
  window.addEventListener('message', function (e) {
    if (e.source !== parentWin) return;
    var m = e.data;
    if (!m || m.type !== 'run' || typeof m.script !== 'string' || worker) return;
    try {
      worker = new Worker(URL.createObjectURL(new Blob([m.script], { type: 'text/javascript' })));
    } catch (err) {
      parentWin.postMessage({ type: 'fatal', message: String(err && err.name) + ': ' + String(err && err.message) }, '*');
      return;
    }
    worker.onmessage = function (ev) { parentWin.postMessage(ev.data, '*'); };
    worker.onerror = function (ev) {
      ev.preventDefault();
      parentWin.postMessage({ type: 'workerError', message: String(ev.message), line: ev.lineno }, '*');
    };
  });
  parentWin.postMessage({ type: 'ready' }, '*');
})();`;

// No network from the sandbox at all: the student's code cannot call the API or send data out.
const CSP =
  "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'";

function buildSrcdoc(csp: boolean): string {
  const meta = csp
    ? `<meta http-equiv="Content-Security-Policy" content="${CSP}">`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8">${meta}</head><body><script>${IFRAME_SCRIPT}</script></body></html>`;
}

type WorkerMessage =
  | { type: "ready" }
  | { type: "fatal"; message: string }
  | { type: "workerError"; message: string; line: number }
  | { type: "done"; results: SpikeResult["results"]; output: string[] };

/** Everything that comes out of the sandbox is untrusted: check the shape before using it. */
function parseMessage(data: unknown): WorkerMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const m = data as Record<string, unknown>;
  switch (m.type) {
    case "ready":
      return { type: "ready" };
    case "fatal":
      return typeof m.message === "string"
        ? { type: "fatal", message: m.message.slice(0, 500) }
        : null;
    case "workerError":
      return typeof m.message === "string" && typeof m.line === "number"
        ? {
            type: "workerError",
            message: m.message.slice(0, 500),
            line: m.line,
          }
        : null;
    case "done": {
      if (!Array.isArray(m.results) || !Array.isArray(m.output)) return null;
      const results = m.results
        .filter(
          (r): r is Record<string, unknown> =>
            typeof r === "object" && r !== null,
        )
        .map((r) => ({
          name: String(r.name).slice(0, 200),
          ok: r.ok === true,
          ...(typeof r.error === "string"
            ? { error: r.error.slice(0, 500) }
            : {}),
        }));
      const output = m.output
        .filter((l): l is string => typeof l === "string")
        .slice(0, 200);
      return { type: "done", results, output };
    }
    default:
      return null;
  }
}

export function runInSandbox(options: SpikeOptions): Promise<SpikeResult> {
  const { code, tests, timeoutMs = 3000, csp = true, onReady } = options;

  return new Promise((resolve) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.setAttribute("aria-hidden", "true");
    iframe.tabIndex = -1;
    iframe.style.cssText =
      "position:absolute;width:0;height:0;border:0;visibility:hidden";
    iframe.srcdoc = buildSrcdoc(csp);

    const t0 = performance.now();
    let tReady = 0;
    let tRun = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let finished = false;

    const finish = (
      partial: Omit<SpikeResult, "timings" | "results" | "output"> &
        Partial<SpikeResult>,
    ) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      clearTimeout(bootTimer);
      window.removeEventListener("message", onMessage);
      iframe.remove(); // destroys the iframe and the worker inside it
      const now = performance.now();
      resolve({
        results: [],
        output: [],
        ...partial,
        timings: {
          ready: tReady - t0,
          run: tRun ? now - tRun : 0,
          total: now - t0,
        },
      });
    };

    function onMessage(event: MessageEvent) {
      if (event.source !== iframe.contentWindow) return; // only our own sandbox
      const message = parseMessage(event.data);
      if (!message) return;

      if (message.type === "ready") {
        clearTimeout(bootTimer);
        tReady = performance.now();
        tRun = tReady;
        onReady?.(iframe);
        iframe.contentWindow?.postMessage(
          { type: "run", script: buildWorkerScript(code, tests) },
          "*",
        );
        timer = setTimeout(() => finish({ status: "timeout" }), timeoutMs);
      } else if (message.type === "done") {
        const passed =
          message.results.length > 0 && message.results.every((r) => r.ok);
        finish({
          status: passed ? "passed" : "failed",
          results: message.results,
          output: message.output,
        });
      } else if (message.type === "workerError") {
        if (/SyntaxError/.test(message.message)) {
          finish({
            status: "syntaxError",
            syntaxError: {
              line: Math.max(1, message.line - PRELUDE_LINES),
              message: message.message,
            },
          });
        } else {
          finish({ status: "failed", message: message.message });
        }
      } else if (message.type === "fatal") {
        finish({ status: "error", message: message.message });
      }
    }

    window.addEventListener("message", onMessage);
    const bootTimer = setTimeout(
      () => finish({ status: "error", message: "sandbox did not start" }),
      5000,
    );
    document.body.appendChild(iframe);
  });
}
