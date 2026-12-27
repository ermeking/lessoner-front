import { expect, test, type Page } from "@playwright/test";

// The runner is checked only here, in a real browser, through the dev page.
type Result = {
  status: string;
  ms: number;
  results: { name: string; passed: boolean; failure?: unknown }[];
  output: { level: string; text: string }[];
  syntaxError?: { line: number; message: string };
  error?: { line: number | null; failure: { name: string; message: string } };
};

const SUM_TESTS = `test({ ru: 'Складывает', en: 'Adds' }, () => {
  expect(sum(2, 3)).toBe(5);
});`;
const EMPTY_TEST = "test({ ru: 't' }, () => {});";

async function run(page: Page, code: string, tests: string): Promise<Result> {
  await page.getByRole("textbox", { name: "Code" }).fill(code);
  await page.getByRole("textbox", { name: "Tests" }).fill(tests);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  const text = await page.getByTestId("result").textContent();
  return JSON.parse(text!) as Result;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/en/dev/runner");
  // Filling the fields before hydration would be lost.
  await page.waitForLoadState("networkidle");
});

test("a correct solution passes, names are in the page language", async ({
  page,
}) => {
  const result = await run(
    page,
    "const sum = (a, b) => a + b;\nconsole.log('hi', [1]);",
    SUM_TESTS,
  );
  expect(result).toMatchObject({
    status: "passed",
    results: [{ name: "Adds", passed: true }],
    output: [{ level: "log", text: "hi [1]" }],
  });
});

test("a wrong solution tells what was expected and what came", async ({
  page,
}) => {
  const result = await run(page, "const sum = (a, b) => a - b;", SUM_TESTS);
  expect(result.status).toBe("failed");
  expect(result.results[0].failure).toEqual({
    type: "assertion",
    matcher: "toBe",
    not: false,
    received: "-1",
    expected: "5",
  });
});

for (const [name, code, tests] of [
  ["in the code", "while (true) {}", EMPTY_TEST],
  [
    "in a test after await",
    "",
    "test({ ru: 't' }, async () => { await null; while (true) {} });",
  ],
]) {
  test(`an endless loop ${name}: TIMEOUT within 3.5 s, the page is alive`, async ({
    page,
  }) => {
    await page.evaluate(() => {
      const state = { last: performance.now(), gap: 0 };
      (window as unknown as { ticks: typeof state }).ticks = state;
      setInterval(() => {
        const now = performance.now();
        state.gap = Math.max(state.gap, now - state.last);
        state.last = now;
      }, 20);
    });
    const result = await run(page, code, tests);
    expect(result.status).toBe("timeout");
    expect(result.ms).toBeGreaterThanOrEqual(3000);
    expect(result.ms).toBeLessThanOrEqual(3500);
    const gap = await page.evaluate(
      () => (window as unknown as { ticks: { gap: number } }).ticks.gap,
    );
    expect(gap).toBeLessThan(1000);
    expect(await page.locator("iframe[sandbox]").count()).toBe(0);
  });
}

test("a syntax error shows the line of the student's code", async ({
  page,
}) => {
  const wrong = await run(page, "const a = 1;\nconst b = ;\nconst c = 3;", "");
  expect(wrong.status).toBe("syntaxError");
  expect(wrong.syntaxError?.line).toBe(2);
  expect(wrong.syntaxError?.message).not.toContain("SyntaxError");

  // The browser notices a missing bracket only at the end of the script, inside the tests.
  const unclosed = await run(
    page,
    "function sum(a, b) {\n  return a;",
    SUM_TESTS,
  );
  expect(unclosed).toMatchObject({
    status: "syntaxError",
    syntaxError: { line: 2 },
  });
});

test("an exception in the code gives its line and keeps the output", async ({
  page,
}) => {
  const result = await run(page, "console.log('before');\nnope();", EMPTY_TEST);
  expect(result).toMatchObject({
    status: "failed",
    results: [],
    output: [{ level: "log", text: "before" }],
    error: {
      line: 2,
      failure: { name: "ReferenceError", message: "nope is not defined" },
    },
  });
});

test("ordinary variable names do not clash with the worker", async ({
  page,
}) => {
  const names = [
    "name",
    "status",
    "origin",
    "close",
    "location",
    "self",
    "event",
    "result",
    "tests",
    "harness",
    "locale",
  ];
  for (const name of names) {
    const result = await run(
      page,
      `const ${name} = 'x';`,
      `test({ ru: 't' }, () => expect(${name}).toBe('x'));`,
    );
    expect(result.status, `const ${name}: ${JSON.stringify(result)}`).toBe(
      "passed",
    );
  }
});

test("code that breaks the harness is a failed run, not a broken sandbox", async ({
  page,
}) => {
  const result = await run(page, "const Object = 1;", EMPTY_TEST);
  expect(result.status).toBe("failed");
});

// Isolation: cookies, storage, the API with the user's session, the network, a clean environment.
test("the isolation self-check passes", async ({ page }) => {
  test.setTimeout(60_000);
  await page.getByRole("button", { name: "Run all checks" }).click();
  await expect(page.getByTestId("verdict")).toBeVisible({ timeout: 45_000 });
  const failed = await page
    .locator('[data-testid^="check-"][data-ok="false"]')
    .allTextContents();
  expect(failed, failed.join("\n")).toEqual([]);
  await expect(page.getByTestId("verdict")).toHaveText("PASS");
  expect(await page.locator('[data-testid^="check-"]').count()).toBe(15);
});
