import { expect, test, type Page } from "@playwright/test";

// A guest solves an exercise. Needs edu-api with the demo seed, like catalog.spec.ts.
const API = process.env.API_INTERNAL_URL ?? "http://localhost:3000";
const LESSON = "/ru/courses/demo-js/variables";

test.beforeAll(async () => {
  const up = await fetch(`${API}/api/v1/catalog/tracks`).then(
    (r) => r.ok,
    () => false,
  );
  test.skip(!up, "edu-api with demo data is not running");
});

const editor = (page: Page) =>
  page.getByRole("textbox", { name: /Код задания/ });
const check = (page: Page) =>
  page.getByRole("button", { name: "Проверить", exact: true });

async function write(page: Page, code: string) {
  await editor(page).fill(code);
}

test("wrong solution → message, right solution → all tests passed, login notice", async ({
  page,
}) => {
  await page.goto(LESSON);
  await expect(page.getByText("Войдите, чтобы сохранить прогресс")).toHaveCount(
    0,
  );

  await write(
    page,
    "function sum(a, b) {\n  console.log(a);\n  return a - b;\n}",
  );
  await check(page).click();
  await expect(page.getByText("Пройдено тестов: 1 из 2")).toBeVisible();
  await expect(page.getByText("Ожидалось 5, получено -1")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Консоль" })).toBeVisible();

  await write(page, "function sum(a, b) {\n  return a + b;\n}");
  await check(page).click();
  await expect(page.getByText("Все тесты пройдены!")).toBeVisible();
  await expect(page.getByRole("link", { name: "Войдите" })).toHaveAttribute(
    "href",
    /\/ru\/login\?next=.*demo-js.*variables/,
  );
});

test("the answer comes into view when the button is at the bottom of the screen", async ({
  page,
}) => {
  await page.goto(LESSON);
  await expect(check(page)).toBeVisible();
  await check(page).evaluate((button) =>
    button.scrollIntoView({ block: "end", behavior: "instant" }),
  );
  await check(page).click();
  await expect(page.getByText(/Пройдено тестов/)).toBeInViewport();
});

test("Ctrl+Enter runs, a syntax error shows its line", async ({ page }) => {
  await page.goto(LESSON);
  await write(page, "const a = 1;\nconst b = ;");
  await editor(page).press("ControlOrMeta+Enter");
  await expect(page.getByText("Ошибка синтаксиса, строка 2")).toBeVisible();
});

test("an endless loop is explained", async ({ page }) => {
  await page.goto(LESSON);
  await write(page, "while (true) {}");
  await check(page).click();
  await expect(page.getByText(/дольше 3 секунд/)).toBeVisible({
    timeout: 8000,
  });
  await expect(check(page)).toBeEnabled();
});

test("the draft survives a reload, reset asks and brings the starter code back", async ({
  page,
}) => {
  await page.goto(LESSON);
  await write(page, "// мой черновик");
  await page.reload();
  await expect(editor(page)).toContainText("мой черновик");

  const reset = page.getByRole("button", { name: "Сбросить" });
  await reset.click();
  await page.getByRole("button", { name: "Отмена" }).click();
  await expect(editor(page)).toContainText("мой черновик");

  await reset.click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Сбросить" })
    .click();
  await expect(editor(page)).toContainText("function sum");
  await expect(reset).toBeDisabled();
  await page.reload();
  await expect(editor(page)).toContainText("function sum");
});

test("hints open one by one", async ({ page }) => {
  await page.goto(LESSON);
  await expect(page.getByText("Не забудьте")).toHaveCount(0);
  await page.getByRole("button", { name: "Подсказка 1 из 3" }).click();
  await expect(page.getByText("Используйте оператор")).toBeVisible();
  await page.getByRole("button", { name: "Подсказка 2 из 3" }).click();
  await page.getByRole("button", { name: "Подсказка 3 из 3" }).click();
  await expect(page.getByText("Не забудьте")).toBeVisible();
  await expect(page.getByRole("button", { name: /Подсказка/ })).toHaveCount(0);
});

test("the keyboard leaves the editor with Tab, nothing overflows", async ({
  page,
}) => {
  await page.goto(LESSON);
  await write(page, `const long = '${"x".repeat(300)}';`);
  await editor(page).press("Tab");
  await expect(check(page)).toBeFocused();
  await check(page).click();
  await expect(page.getByTestId("results")).toBeVisible();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
