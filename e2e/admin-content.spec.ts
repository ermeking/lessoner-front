import { expect, test, type Page } from "@playwright/test";
import { loginAsAdmin, registerByApi, requireApi } from "./helpers";

test.use({ viewport: { width: 768, height: 1024 } });
test.beforeEach(({}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop",
    "the admin panel is for tablets and wider",
  );
});
test.beforeAll(requireApi);

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const box = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true });
const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name });

test("a course from nothing: create, order, review, publish, unpublish, delete", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const slug = `e2e-${Date.now()}`;
  await loginAsAdmin(page);
  await page.goto("/ru/admin");
  await page.getByRole("link", { name: "Контент" }).click();

  // A course; the errors come from the browser and from the API.
  await page.getByRole("link", { name: "Новый курс" }).click();
  await expect(heading(page, "Новый курс")).toBeVisible();
  await box(page, "Slug").fill("Плохой slug");
  await button(page, "Создать").click();
  await expect(
    page.getByText("Только латиница в нижнем регистре"),
  ).toBeVisible();
  await box(page, "Slug").fill("demo-js");
  await button(page, "Создать").click();
  await expect(page.getByText("Такой slug уже есть")).toBeVisible();
  await box(page, "Slug").fill(slug);
  await page.getByLabel("Доступ").selectOption("PAID");
  await button(page, "Создать").click();
  await expect(page.getByText("Для платного курса нужна цена")).toBeVisible();
  await page.getByLabel("Доступ").selectOption("FREE");
  await page.getByLabel("Опубликовано").check();
  await button(page, "Создать").click();
  await expect(heading(page, slug)).toBeVisible();

  await page.getByRole("link", { name: "Новый модуль" }).click();
  await expect(heading(page, "Новый модуль")).toBeVisible();
  await box(page, "Slug").fill("start");
  await button(page, "Создать").click();
  await expect(heading(page, "start")).toBeVisible();
  const moduleUrl = page.url();

  for (const lesson of ["first", "second"]) {
    await page.goto(moduleUrl);
    await page.getByRole("link", { name: "Новый урок" }).click();
    await expect(heading(page, "Новый урок")).toBeVisible();
    await box(page, "Slug").fill(lesson);
    await button(page, "Создать").click();
    await expect(heading(page, lesson)).toBeVisible();
  }
  await page.goto(moduleUrl);
  await button(page, "Поднять: second").click();
  await expect(button(page, "Поднять: second")).toBeDisabled();
  await page.reload();
  await expect(button(page, "Опустить: first")).toBeDisabled();

  // An exercise whose solution is wrong is saved only on purpose.
  await page.getByRole("link", { name: "first first" }).click();
  await page.getByRole("link", { name: "Новое задание" }).click();
  await expect(heading(page, "Новое задание")).toBeVisible();
  await box(page, "Slug").fill("sum");
  await box(page, "Эталонное решение").fill("const sum = (a, b) => a - b;");
  await box(page, "Тесты").fill(
    "test({ ru: 'Складывает' }, () => expect(sum(2, 3)).toBe(5));",
  );
  await button(page, "Прогнать эталон").click();
  await expect(page.getByText("Ожидалось 5, получено -1")).toBeVisible();
  await button(page, "Создать").click();
  await expect(page.getByText("Эталон не проходит тесты")).toBeVisible();
  await button(page, "Отмена").click();
  await box(page, "Эталонное решение").fill("const sum = (a, b) => a + b;");
  await button(page, "Создать").click();
  await expect(heading(page, "sum")).toBeVisible();

  // Text: write → preview → review → the queue → publish.
  await page.getByRole("link", { name: "first", exact: true }).click();
  await page.getByRole("link", { name: "first: RU, Нет перевода" }).click();
  await expect(button(page, "Сохранить")).toBeDisabled();
  await box(page, "Название").fill(`Урок ${slug}`);
  await box(page, "Текст урока").fill(":::tip\nПроверка **жирного**.\n:::");
  await button(page, "Предпросмотр").click();
  await expect(page.locator(".prose-content strong")).toHaveText("жирного");
  await button(page, "Сохранить").click();
  await expect(page.getByText("Черновик")).toBeVisible();
  await button(page, "На проверку").click();
  await page.getByRole("link", { name: "На проверке" }).click();
  await page.getByRole("combobox", { name: "Язык" }).selectOption("ru");
  await expect(page).toHaveURL(/lang=ru/);
  await page.getByRole("link", { name: new RegExp(`Урок ${slug}`) }).click();
  await box(page, "Название").fill(`Урок ${slug}!`);
  await expect(button(page, "Опубликовать")).toBeDisabled();
  // Unsaved changes are not lost by accident.
  page.once("dialog", (dialog) => void dialog.dismiss());
  await page.getByRole("link", { name: "На проверке" }).click();
  await expect(box(page, "Название")).toHaveValue(`Урок ${slug}!`);
  await button(page, "Сохранить").click();
  await button(page, "Опубликовать").click();
  await expect(button(page, "Снять с публикации")).toBeVisible();

  // The other language shows the original next to the editor.
  await page
    .getByRole("navigation", { name: "Язык перевода" })
    .getByRole("link", { name: "ky" })
    .click();
  await expect(
    page.getByRole("region", { name: "Русский оригинал" }),
  ).toContainText("жирного");
  await page
    .getByRole("navigation", { name: "Язык перевода" })
    .getByRole("link", { name: "ru" })
    .click();
  await button(page, "Снять с публикации").click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Снять с публикации" })
    .click();
  await expect(button(page, "На проверку")).toBeVisible();

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);

  await page
    .getByRole("navigation", { name: "Где находится" })
    .getByRole("link", { name: slug, exact: true })
    .click();
  await button(page, "Удалить").click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Удалить" })
    .click();
  await expect(page).toHaveURL(/\/admin\/content$/);
  await expect(page.getByText(slug)).toHaveCount(0);
});

test("a lesson with submissions is not deleted, the reason is shown", async ({
  page,
  browser,
}) => {
  const student = await browser.newContext({
    baseURL: "http://localhost:3001",
  });
  const studentPage = await student.newPage();
  await registerByApi(studentPage);
  const lesson = (await (
    await studentPage.request.get(
      "/api/v1/catalog/courses/demo-js/lessons/hello-world?locale=ru",
    )
  ).json()) as { exercises: { id: string }[] };
  await studentPage.request.post(
    `/api/v1/learning/exercises/${lesson.exercises[0].id}/submissions`,
    {
      headers: { Origin: "http://localhost:3001" },
      data: { code: "x", passed: false, testsPassed: 0, testsTotal: 2 },
    },
  );
  await student.close();

  await loginAsAdmin(page);
  await page.goto(`/ru/admin/content/exercises/${lesson.exercises[0].id}`);
  await button(page, "Удалить").click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Удалить" })
    .click();
  await expect(page.getByText(/Удалить нельзя/)).toBeVisible();
  await expect(heading(page, "Привет, мир")).toBeVisible();
});
