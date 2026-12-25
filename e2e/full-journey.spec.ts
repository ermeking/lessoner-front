import { expect, test, type Page } from "@playwright/test";
import { newEmail, PASSWORD } from "./helpers";

/**
 * QA-01: the whole way of a student against a deployed site. Not a part of the usual run:
 *
 *   E2E_BASE_URL=https://example.kg ADMIN_EMAIL=… ADMIN_PASSWORD=… pnpm test:qa
 *
 * By default it takes the lesson `demo-js/hello-world` of the demo seed. For another one set QA_COURSE,
 * QA_LESSON and QA_SOLUTIONS (one per exercise, separated by a line with `---`). The course must be
 * free and published, the lesson must be its first one and have no Kyrgyz translation: the test
 * publishes one, takes it back and leaves it as a draft «QA сабак». It also leaves one new user.
 */
test.skip(!process.env.QA, "run with `pnpm test:qa`");
test.describe.configure({ retries: 0 });

const COURSE = process.env.QA_COURSE ?? "demo-js";
const LESSON = process.env.QA_LESSON ?? "hello-world";
const SOLUTIONS = (
  process.env.QA_SOLUTIONS ??
  "function greet() { console.log('Hello, World!'); }"
).split("\n---\n");

const lessonUrl = (locale: string) => `/${locale}/courses/${COURSE}/${LESSON}`;
const editors = (page: Page) =>
  page.getByRole("textbox", { name: /Код задания/ });
const checks = (page: Page) =>
  page.getByRole("button", { name: "Проверить", exact: true });

async function solveAll(page: Page) {
  await expect(editors(page)).toHaveCount(SOLUTIONS.length);
  for (const [index, code] of SOLUTIONS.entries()) {
    await editors(page).nth(index).fill(code);
    await checks(page).nth(index).click();
    await expect(page.getByText("Все тесты пройдены!")).toHaveCount(index + 1);
  }
}

test("guest → account → progress → Kyrgyz translation", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(180_000);
  const pending = page.getByText("Котормо даярдалууда");

  await test.step("a guest reads a free lesson and runs the tests", async () => {
    await page.goto(`/ru/courses/${COURSE}`);
    await page.getByRole("link", { name: "Начать", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${LESSON}$`));
    await solveAll(page);
    await page.getByRole("link", { name: "Войдите" }).first().click();
  });

  await test.step("signs up and comes back; the lesson is counted", async () => {
    await page.getByRole("link", { name: "Нет аккаунта? Регистрация" }).click();
    await page.getByLabel("Имя", { exact: true }).fill("QA");
    await page.getByLabel("Email", { exact: true }).fill(newEmail());
    await page.getByLabel("Пароль", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Создать аккаунт" }).click();
    await expect(page).toHaveURL(new RegExp(`/${LESSON}$`));
    await solveAll(page);
    await expect(
      page.getByText(/Урок пройден!|Курс пройден до конца!/).first(),
    ).toBeVisible();
  });

  await test.step("the dashboard shows the progress", async () => {
    await page.goto("/ru/dashboard");
    await expect(page.getByText(/Пройдено уроков: 1 из/)).toBeVisible();
  });

  await test.step("in Kyrgyz the lesson is marked as not translated", async () => {
    await page.goto(lessonUrl("ky"));
    await expect(pending.first()).toBeVisible();
  });

  const admin = await browser.newContext({ baseURL });
  const headers = { Origin: new URL(baseURL!).origin };
  const login = await admin.request.post("/api/v1/auth/login", {
    headers,
    data: {
      email: process.env.ADMIN_EMAIL ?? "admin@example.com",
      password: process.env.ADMIN_PASSWORD ?? "change-me-please",
    },
  });
  expect(login.status(), "administrator login").toBe(200);
  const { id } = (await (
    await admin.request.get(
      `/api/v1/catalog/courses/${COURSE}/lessons/${LESSON}?locale=ru`,
    )
  ).json()) as { id: string };
  const adminPage = await admin.newPage();
  const button = (name: string) =>
    adminPage.getByRole("button", { name, exact: true });

  // Somebody's translation must not be overwritten.
  const existing = await admin.request.get(
    `/api/v1/admin/lessons/${id}/translations/ky`,
  );
  if (existing.ok()) {
    const { title } = (await existing.json()) as { title: string };
    expect(title, "the lesson already has a Kyrgyz text").toBe("QA сабак");
  }

  try {
    await test.step("an administrator publishes the translation", async () => {
      await adminPage.goto(`/ru/admin/translations/lessons/${id}/ky`);
      await adminPage.getByLabel("Название", { exact: true }).fill("QA сабак");
      await adminPage
        .getByRole("textbox", { name: "Текст урока" })
        .fill(`Текшерүү тексти ${Date.now()}.`);
      await button("Сохранить").click();
      await button("На проверку").click();
      await button("Опубликовать").click();
      await expect(button("Снять с публикации")).toBeVisible();
    });

    await test.step("the mark disappears", async () => {
      await page.reload();
      await expect(
        page.getByRole("heading", { level: 1, name: "QA сабак" }),
      ).toBeVisible();
      await expect(page.getByText(/Текшерүү тексти/)).toBeVisible();
      await expect(
        page.getByRole("status").filter({ hasText: "Котормо даярдалууда" }),
      ).toHaveCount(0);
    });
  } finally {
    const response = await admin.request.patch(
      `/api/v1/admin/lessons/${id}/translations/ky/status`,
      { headers, data: { status: "DRAFT" } },
    );
    expect(response.ok(), "the test translation is unpublished").toBe(true);
    await admin.close();
  }
});
