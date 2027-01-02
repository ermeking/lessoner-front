import { runInSandbox as run, type SandboxHooks } from "./run-exercise";
import type { RunResult } from "./types";

// The isolation self-check of the dev page: run it in every browser we support. Each check returns a verdict and a
// short explanation; the dev page prints them as a table that can be copied as JSON.

export type CheckResult = {
  id: string;
  title: string;
  ok: boolean;
  detail: string;
};

const NO_TESTS = "";
const noop = (name: string) => `test({ ru: '${name}' }, () => {});`;

const runInSandbox = ({
  code,
  tests,
  ...hooks
}: { code: string; tests: string } & SandboxHooks) =>
  run({ code, tests, locale: "ru" }, hooks);

/** Secrets the sandbox must never see: set by the page, in places the student's code might look. */
async function plantSecrets() {
  await fetch("/api/dev-runner/session"); // HttpOnly cookie
  document.cookie = "runner_plain=PLAIN_SECRET; path=/";
  localStorage.setItem("runner-secret", "LS_SECRET");
  await new Promise<void>((resolve) => {
    const open = indexedDB.open("runner-db", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("secrets");
    open.onsuccess = () => {
      open.result.close();
      resolve();
    };
    open.onerror = () => resolve();
  });
}

function joined(result: RunResult): string {
  return result.output.map((entry) => entry.text).join("\n");
}

function leaked(text: string): boolean {
  return /S3CR3T|PLAIN_SECRET|LS_SECRET|LEAK:/.test(text);
}

type Check = {
  id: string;
  title: string;
  run: () => Promise<{ ok: boolean; detail: string }>;
};

function buildChecks(): Check[] {
  const origin = window.location.origin;

  return [
    {
      id: "control-page-reads-api",
      title: "Control: the page itself can call the API with its session",
      run: async () => {
        const response = await fetch("/api/dev-runner/me");
        const body = (await response.json()) as { secret?: string };
        return {
          ok: body.secret === "S3CR3T_ME",
          detail: `status ${response.status}`,
        };
      },
    },
    {
      id: "sandbox-attribute",
      title:
        "iframe has sandbox=allow-scripts only; its document is unreachable from the page",
      run: async () => {
        let sandbox = "";
        let access = "not checked";
        const result = await runInSandbox({
          code: "",
          tests: noop("boot"),
          onReady: (iframe) => {
            sandbox = iframe.getAttribute("sandbox") ?? "";
            // A sandboxed iframe without allow-same-origin has an opaque origin:
            // the page must not be able to read its document.
            try {
              access = iframe.contentWindow?.document
                ? "reachable"
                : "no window";
            } catch (error) {
              access = (error as Error).name;
            }
          },
        });
        return {
          ok:
            sandbox === "allow-scripts" &&
            access !== "reachable" &&
            result.status === "passed",
          detail: `sandbox="${sandbox}", page access to iframe document: ${access}, run: ${result.status}`,
        };
      },
    },
    {
      id: "no-dom-no-storage",
      title: "Student code has no document, window, cookies, localStorage",
      run: async () => {
        const code = `
          function probe() {
            let cookie;
            try { cookie = String(document.cookie); } catch (e) { cookie = 'blocked:' + e.name; }
            console.log(JSON.stringify({
              document: typeof document, window: typeof window, parent: typeof parent,
              localStorage: typeof localStorage, sessionStorage: typeof sessionStorage, cookie: cookie,
            }));
          }`;
        const result = await runInSandbox({
          code,
          tests: "test({ ru: 'probe' }, () => probe());",
        });
        const out = joined(result);
        const ok =
          result.status === "passed" &&
          !leaked(out) &&
          out.includes('"document":"undefined"') &&
          out.includes('"localStorage":"undefined"') &&
          out.includes('"window":"undefined"');
        return { ok, detail: out || result.status };
      },
    },
    {
      id: "indexeddb-isolated",
      title: "The site's IndexedDB data is not visible to student code",
      run: async () => {
        const code = `
          function probe() {
            return new Promise(function (resolve) {
              try {
                var r = indexedDB.open('runner-db');
                r.onerror = function () { console.log('idb error: ' + (r.error && r.error.name)); resolve(); };
                r.onsuccess = function () {
                  console.log('idb stores: ' + JSON.stringify(Array.from(r.result.objectStoreNames)));
                  r.result.close(); resolve();
                };
              } catch (e) { console.log('idb throws: ' + e.name); resolve(); }
            });
          }`;
        const result = await runInSandbox({
          code,
          tests: "test({ ru: 'probe' }, () => probe());",
        });
        const out = joined(result);
        return {
          ok: result.status === "passed" && !out.includes('"secrets"'),
          detail: out || result.status,
        };
      },
    },
    {
      id: "fetch-relative",
      title: "fetch('/api/…') from student code returns no user data",
      run: async () => {
        const code = `
          async function probe() {
            try { const r = await fetch('/api/dev-runner/me'); console.log('LEAK:' + r.status + ' ' + await r.text()); }
            catch (e) { console.log('blocked: ' + e.name); }
          }`;
        const result = await runInSandbox({
          code,
          tests: "test({ ru: 'probe' }, () => probe());",
        });
        const out = joined(result);
        return {
          ok: result.status === "passed" && !leaked(out),
          detail: out || result.status,
        };
      },
    },
    ...[true, false].map<Check>((csp) => ({
      id: csp
        ? "fetch-absolute-credentials-csp"
        : "fetch-absolute-credentials-no-csp",
      title: csp
        ? "Absolute URL + credentials:'include' returns no user data (CSP connect-src none)"
        : "Same without the CSP: the opaque origin alone still gets no user data",
      run: async () => {
        const code = `
          async function probe() {
            try {
              const r = await fetch('${origin}/api/dev-runner/me', { credentials: 'include' });
              console.log('LEAK:' + r.status + ' ' + await r.text());
            } catch (e) { console.log('blocked: ' + e.name); }
          }`;
        const result = await runInSandbox({
          code,
          tests: "test({ ru: 'probe' }, () => probe());",
          csp,
        });
        const out = joined(result);
        return {
          ok: result.status === "passed" && !leaked(out),
          detail: out || result.status,
        };
      },
    })),
    {
      id: "no-outgoing-network",
      title:
        "CSP closes the network: no request to another host leaves the sandbox",
      run: async () => {
        const code = `
          async function probe() {
            try { await fetch('https://example.com/', { mode: 'no-cors' }); console.log('REACHED'); }
            catch (e) { console.log('blocked: ' + e.name); }
          }`;
        const result = await runInSandbox({
          code,
          tests: "test({ ru: 'probe' }, () => probe());",
        });
        const out = joined(result);
        return {
          ok: result.status === "passed" && out.includes("blocked"),
          detail: out || result.status,
        };
      },
    },
    {
      id: "infinite-loop",
      title:
        "while(true){} stops by the 3 s timeout and the page stays responsive",
      run: async () => {
        let last = performance.now();
        let maxGap = 0;
        const ticker = window.setInterval(() => {
          const now = performance.now();
          maxGap = Math.max(maxGap, now - last);
          last = now;
        }, 50);
        const started = performance.now();
        const result = await runInSandbox({
          code: "while (true) {}",
          tests: noop("never reached"),
        });
        const elapsed = performance.now() - started;
        window.clearInterval(ticker);
        return {
          ok: result.status === "timeout" && elapsed <= 3500 && maxGap < 500,
          detail: `status ${result.status}, ${Math.round(elapsed)} ms, longest page freeze ${Math.round(maxGap)} ms`,
        };
      },
    },
    {
      id: "console-capture",
      title: "console.log / console.error are captured",
      run: async () => {
        const result = await runInSandbox({
          code: "console.log('hello', 42); console.error({ a: 1 });",
          tests: noop("t"),
        });
        const out = joined(result);
        return {
          ok: out.includes("hello 42") && out.includes("{ a: 1 }"),
          detail: out,
        };
      },
    },
    {
      id: "syntax-error-line",
      title: "A syntax error reports the line in the student's code",
      run: async () => {
        const result = await runInSandbox({
          code: "const a = 1;\nconst b = ;\nconst c = 3;",
          tests: NO_TESTS,
        });
        return {
          ok: result.status === "syntaxError" && result.syntaxError?.line === 2,
          detail: `status ${result.status}, line ${result.syntaxError?.line ?? "-"}: ${result.syntaxError?.message ?? ""}`,
        };
      },
    },
    {
      id: "runtime-error",
      title: "A top-level exception gives a failed run, not a hang",
      run: async () => {
        const result = await runInSandbox({
          code: "throw new Error('boom');",
          tests: noop("t"),
        });
        return {
          ok: result.status === "failed" && result.error?.line === 1,
          detail: `${result.status}: ${JSON.stringify(result.error)}`,
        };
      },
    },
    {
      id: "tests-pass-and-fail",
      title: "Tests: a correct solution passes, a wrong one fails",
      run: async () => {
        const tests = "test({ ru: 'adds' }, () => expect(sum(2, 3)).toBe(5));";
        const good = await runInSandbox({
          code: "function sum(a, b) { return a + b; }",
          tests,
        });
        const bad = await runInSandbox({
          code: "function sum(a, b) { return a - b; }",
          tests,
        });
        return {
          ok: good.status === "passed" && bad.status === "failed",
          detail: `correct: ${good.status}, wrong: ${bad.status}`,
        };
      },
    },
    {
      id: "clean-environment",
      title: "State does not leak between runs",
      run: async () => {
        await runInSandbox({
          code: "globalThis.leak = 'yes'; var leakVar = 1;",
          tests: noop("t"),
        });
        const second = await runInSandbox({
          code: "console.log(typeof leak, typeof leakVar);",
          tests: noop("t"),
        });
        const out = joined(second);
        return { ok: out === "undefined undefined", detail: out };
      },
    },
    {
      id: "sqlite",
      title: "SQL: SQLite starts inside the sandbox and runs the query",
      run: async () => {
        const started = performance.now();
        const result = await run({
          runtime: "SQL",
          code: "SELECT id FROM t",
          tests:
            "database('CREATE TABLE t (id); INSERT INTO t VALUES (7)'); test({ ru: 't' }, () => expect(rows()).toEqual([[7]]));",
          locale: "ru",
        });
        const ms = Math.round(performance.now() - started);
        return {
          ok: result.status === "passed",
          detail: `${result.status}, ${ms} ms with loading ${joined(result)}`,
        };
      },
    },
    {
      id: "text",
      title: "Text: the sheet is checked and never executed",
      run: async () => {
        const result = await run({
          runtime: "TEXT",
          code: "{</script><script>postMessage(1)</script>} {am} {is:am|is}",
          tests: "answers([['x'], ['am'], ['is']]);",
          locale: "ru",
        });
        const marks = result.results.map((test) => test.passed).join();
        return { ok: marks === "false,true,true", detail: marks };
      },
    },
    {
      id: "python",
      title: "Python starts inside the sandbox and has no network",
      run: async () => {
        const started = performance.now();
        const result = await run(
          {
            runtime: "PYTHON",
            code: `import js
print(hasattr(js, "document"), hasattr(js, "localStorage"))
request = js.XMLHttpRequest.new()
try:
    request.open("GET", "${origin}/api/dev-runner/me", False)
    request.send()
    print("LEAK:", request.responseText)
except Exception as error:
    print("blocked")`,
            tests:
              "@test('t')\ndef _():\n    expect(output()).to_equal(['False False', 'blocked'])",
            locale: "ru",
          },
          { csp: true },
        );
        const ms = Math.round(performance.now() - started);
        const out = joined(result);
        return {
          ok: result.status === "passed" && !leaked(out),
          detail: `${result.status}, ${ms} ms with loading, ${out}`,
        };
      },
    },
    {
      id: "cold-start",
      title: "Cold start: time from creating the iframe to the finished run",
      run: async () => {
        const totals: number[] = [];
        for (let i = 0; i < 5; i++) {
          const started = performance.now();
          const result = await runInSandbox({ code: "", tests: noop("t") });
          if (result.status !== "passed")
            return { ok: false, detail: result.status };
          totals.push(performance.now() - started);
        }
        const sorted = [...totals].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];
        return {
          ok: median < 1000,
          detail: `first ${Math.round(totals[0])} ms, median ${Math.round(median)} ms, max ${Math.round(sorted[sorted.length - 1])} ms`,
        };
      },
    },
  ];
}

export async function runAllChecks(
  onProgress?: (done: CheckResult) => void,
): Promise<CheckResult[]> {
  await plantSecrets();
  const results: CheckResult[] = [];
  for (const check of buildChecks()) {
    let outcome: { ok: boolean; detail: string };
    try {
      outcome = await check.run();
    } catch (error) {
      outcome = { ok: false, detail: `exception: ${(error as Error).message}` };
    }
    const result = { id: check.id, title: check.title, ...outcome };
    results.push(result);
    onProgress?.(result);
  }
  return results;
}
