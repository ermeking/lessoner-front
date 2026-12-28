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
  expect(await page.locator('[data-testid^="check-"]').count()).toBe(17);
});

test.describe("SQL", () => {
  const DATABASE =
    "database(`CREATE TABLE products (name TEXT, price INTEGER); INSERT INTO products VALUES ('Tea', 90), ('Cup', NULL);`);\n";
  const TESTS = `${DATABASE}test({ ru: 'Все товары' }, () => {
    expect(rows()).toEqual([['Tea', 90], ['Cup', null]]);
    expect(rows("DELETE FROM products WHERE name = 'Tea'")).toEqual([['Cup', null]]);
  });`;
  test.beforeEach(({ page }) =>
    page.getByRole("combobox", { name: "Runtime" }).selectOption("SQL"),
  );

  test("runs the query and prints its result", async ({ page }) => {
    const result = await run(page, "SELECT * FROM products", TESTS);
    expect(result).toMatchObject({
      status: "passed",
      output: [
        {
          level: "log",
          text: "name | price\n-----+------\nTea  | 90\nCup  | NULL",
        },
      ],
    });
  });

  test("a wrong query is the student's error, not JavaScript", async ({
    page,
  }) => {
    const wrong = await run(page, "SELECT prise FROM products", TESTS);
    expect(wrong).toMatchObject({
      status: "failed",
      results: [],
      error: {
        line: null,
        failure: { name: "SQL", message: "no such column: prise" },
      },
    });
    const script = await run(page, '"}); postMessage("x"); ({"', TESTS);
    expect(script.error?.failure.name).toBe("SQL");
  });

  test("an endless query is stopped", async ({ page }) => {
    const result = await run(
      page,
      "WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n) SELECT count(*) FROM n",
      TESTS,
    );
    expect(result.status).toBe("timeout");
  });

  test("the network is closed after SQLite is loaded too", async ({ page }) => {
    const result = await run(
      page,
      "SELECT 1",
      `${DATABASE}test({ ru: 'сеть' }, async () => {
        let blocked = false;
        try { await fetch('${new URL("/api/v1/health", page.url()).href}'); } catch { blocked = true; }
        expect(blocked).toBe(true);
      });`,
    );
    expect(result.status).toBe("passed");
  });
});

test.describe("Python", () => {
  test.describe.configure({ timeout: 90_000 });
  const TESTS = `@test('Складывает', 'Adds')
def _():
    expect(total([1, 2])).to_equal(3)
`;
  // The first start is slow, `run` of this file waits 5 seconds only.
  async function python(page: Page, code: string, tests = TESTS) {
    await page
      .getByRole("combobox", { name: "Runtime" })
      .selectOption("PYTHON");
    await page.getByRole("textbox", { name: "Code" }).fill(code);
    await page.getByRole("textbox", { name: "Tests" }).fill(tests);
    await page.getByRole("button", { name: "Run", exact: true }).click();
    const result = page.getByTestId("result");
    await expect(result).toBeVisible({ timeout: 60_000 });
    return JSON.parse((await result.textContent())!) as Result;
  }

  test("runs the code and shows values the way Python does", async ({
    page,
  }) => {
    const good = await python(
      page,
      "def total(prices):\n    return sum(prices)\n\nprint('hi', [True, None])",
    );
    expect(good).toMatchObject({
      status: "passed",
      results: [{ name: "Adds", passed: true }],
      output: [{ level: "log", text: "hi [True, None]" }],
    });
    const wrong = await python(page, "def total(prices):\n    pass");
    expect(wrong.results[0].failure).toMatchObject({
      matcher: "toEqual",
      received: "None",
      expected: "3",
    });
  });

  test("errors point to the line of the student", async ({ page }) => {
    const syntax = await python(page, "x = 1\nif x\n    pass");
    expect(syntax).toMatchObject({
      status: "syntaxError",
      syntaxError: { line: 2, message: "expected ':'" },
    });
    const crash = await python(page, "print('before')\nprices['tea']");
    expect(crash).toMatchObject({
      status: "failed",
      output: [{ text: "before" }],
      error: { line: 2, failure: { name: "NameError" } },
    });
  });

  test("an endless loop is stopped, the next run is clean", async ({
    page,
  }) => {
    const loop = await python(page, "leak = 1\nwhile True:\n    pass");
    expect(loop.status).toBe("timeout");
    const next = await python(page, "leak");
    expect(next.error?.failure.name).toBe("NameError");
  });
});
