import { expect, test, type Page } from "@playwright/test";
import { registerByApi, requireApi } from "./helpers";

// A signed-in student: submissions, order of lessons, hints, the solution.
test.beforeEach(({}, testInfo) => {
  test.skip(
    testInfo.project.name !== "mobile-375",
    "checked on the phone width",
  );
});
test.beforeAll(requireApi);

const FIRST = "/ru/courses/demo-js/hello-world";
const SECOND = "/ru/courses/demo-js/variables";
const GREET = "function greet() {\n  console.log('Hello, World!');\n}";

const editor = (page: Page) =>
  page.getByRole("textbox", { name: /Код задания/ });

async function solve(page: Page, code: string) {
  await editor(page).fill(code);
  const saved = page.waitForResponse((r) => r.url().includes("/submissions"));
  await page.getByRole("button", { name: "Проверить", exact: true }).click();
  return saved;
}

test("wrong → saved as failed, right → lesson completed, the next one opens", async ({
  page,
}) => {
  await registerByApi(page);
  await page.goto(SECOND);
  const closed = await solve(page, "const sum = (a, b) => a + b;");
  expect(closed.status()).toBe(403);
  await expect(page.getByText(/Результат не засчитан/)).toBeVisible();
  await page.getByRole("link", { name: "«Привет, мир»" }).click();
  await expect(page).toHaveURL(/hello-world$/);

  const wrong = await solve(page, "function greet() {}");
  expect(wrong.status()).toBe(201);
  expect(wrong.request().postDataJSON()).toMatchObject({
    passed: false,
    testsPassed: 1,
    testsTotal: 2,
  });
  await expect(page.getByText("Урок пройден!")).toHaveCount(0);

  const right = await solve(page, GREET);
  expect(right.request().postDataJSON()).toMatchObject({ passed: true });
  await expect(page.getByText("Урок пройден!")).toBeVisible();
  await expect(page.getByText("Задание решено")).toBeVisible();

  // The outline is updated without a reload.
  await page.getByRole("button", { name: "Содержание курса" }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("link", { name: /Урок пройден.*Привет, мир/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await page
    .getByRole("status")
    .getByRole("link", { name: "Следующий урок" })
    .click();
  await expect(page).toHaveURL(/variables$/);
  const next = await solve(page, "const sum = (a, b) => a + b;");
  expect(next.status()).toBe(201);
  await expect(page.getByText("Курс пройден до конца!")).toBeVisible();
});

test("hints, the solution and the last code come back from the API", async ({
  page,
}) => {
  await registerByApi(page);
  await page.goto(FIRST);
  const show = page.getByRole("button", { name: "Показать решение" });
  await expect(show).toBeDisabled();
  await solve(page, "// моя попытка\nfunction greet() {}");
  for (const n of [1, 2, 3]) {
    await page.getByRole("button", { name: `Подсказка ${n} из 3` }).click();
  }
  await expect(show).toBeEnabled();
  await show.click();
  await expect(
    page.locator("pre", { hasText: "console.log('Hello, World!')" }),
  ).toBeVisible();

  // Another device: nothing in localStorage, everything from the API.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(editor(page)).toContainText("моя попытка");
  await expect(page.getByText("Функция объявляется словом")).toBeVisible();
  await expect(page.getByRole("button", { name: /Подсказка/ })).toHaveCount(0);
  await expect(show).toBeEnabled();
});

test("a lesson without exercises is completed with a button", async ({
  page,
}) => {
  await page.goto("/ru/courses/demo-paid/intro");
  await expect(page.getByRole("button", { name: "Урок прочитан" })).toHaveCount(
    0,
  );
  await expect(page.getByText("чтобы сохранить прогресс")).toBeVisible();

  await registerByApi(page);
  await page.reload();
  await page.getByRole("button", { name: "Урок прочитан" }).click();
  await expect(page.getByText("Урок пройден!")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Урок прочитан" })).toHaveCount(
    0,
  );
});

test("the dashboard and the course page follow the progress without a reload", async ({
  page,
}) => {
  await registerByApi(page);
  await page.goto("/ru/dashboard");
  await expect(page.getByText("Начатых курсов пока нет")).toBeVisible();
  // Only links from here on: a full page load would hide a stale cache.
  await page.getByRole("link", { name: /Основы JavaScript/ }).click();
  await page.getByRole("link", { name: "Начать", exact: true }).click();
  await expect(page).toHaveURL(/hello-world$/);
  await solve(page, GREET);
  await expect(page.getByText("Урок пройден!")).toBeVisible();

  await page
    .getByRole("navigation", { name: "Навигационная цепочка" })
    .getByRole("link", { name: "Основы JavaScript" })
    .click();
  await expect(page.getByRole("link", { name: "Продолжить" })).toBeVisible();

  await page.getByRole("button", { name: /Меню аккаунта/ }).click();
  await page.getByRole("menuitem", { name: "Кабинет" }).click();
  await expect(page.getByText("Пройдено уроков: 1 из 2")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "50",
  );
  await page.getByRole("link", { name: "Продолжить" }).click();
  await expect(page).toHaveURL(/variables$/);

  await solve(page, "const sum = (a, b) => a + b;");
  await page.getByRole("link", { name: "В кабинет" }).click();
  await expect(page.getByText("Пройдено уроков: 2 из 2")).toBeVisible();
  await expect(page.getByText("Продолжить обучение")).toHaveCount(0);
});
