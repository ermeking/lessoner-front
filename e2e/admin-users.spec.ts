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
const confirm = (page: Page, name: string) =>
  page.getByRole("alertdialog").getByRole("button", { name }).click();

test("a report from a student gets to the queue and is resolved", async ({
  page,
  browser,
}) => {
  const text = `Непонятно условие ${Date.now()}`;
  const student = await (
    await browser.newContext({ baseURL: "http://localhost:3001" })
  ).newPage();
  await student.goto("/ru/courses/demo-js/hello-world");
  await expect(button(student, "Сообщить о проблеме в уроке")).toHaveCount(0);
  await registerByApi(student);
  await student.reload();
  await expect(button(student, "Сообщить о проблеме в уроке")).toBeVisible();
  await button(student, "Сообщить о проблеме в задании").click();
  await button(student, "Отправить").click();
  await expect(student.getByText("Обязательное поле")).toBeVisible();
  await student.getByLabel("Сообщение").fill(text);
  await button(student, "Отправить").click();
  await expect(student.getByText("Сообщение отправлено")).toBeVisible();

  await loginAsAdmin(page);
  await page.goto("/ru/admin");
  await page.getByRole("link", { name: /Новые обращения/ }).click();
  const card = page.getByRole("listitem").filter({ hasText: text });
  await expect(card).toContainText("Язык ученика: RU");
  await expect(
    card.getByRole("link", { name: "Открыть задание hello-world в админке" }),
  ).toBeVisible();
  await card.getByRole("button", { name: "Решено" }).click();
  await expect(card).toHaveCount(0);
  await button(page, "Решённые").click();
  await expect(page).toHaveURL(/status=RESOLVED/);
  await expect(card).toContainText("Admin");
});

test("find a user, give a course, revoke it, block and unblock", async ({
  page,
  browser,
}) => {
  const student = await (
    await browser.newContext({ baseURL: "http://localhost:3001" })
  ).newPage();
  const email = await registerByApi(student);
  await student.goto("/ru/courses/demo-paid/next-step");
  const closed = student.getByRole("heading", {
    name: "Урок доступен после покупки",
  });
  await expect(closed).toBeVisible();

  await loginAsAdmin(page);
  await page.goto("/ru/admin/users");
  await page.getByRole("searchbox").fill(email);
  await button(page, "Найти").click();
  await expect(page).toHaveURL(/search=/);
  await expect(page.getByRole("row")).toHaveCount(2);
  await page.getByRole("link", { name: new RegExp(email) }).click();
  await expect(page.getByText("Доступов нет.")).toBeVisible();

  await page
    .getByRole("combobox", { name: "Выбрать курс" })
    .selectOption({ label: "Платный демо-курс" });
  await page.getByLabel("Причина").fill("Подарок");
  await button(page, "Выдать курс").click();
  await expect(page.getByText(/Выдан вручную.*Подарок/)).toBeVisible();
  await student.reload();
  await expect(
    student.getByRole("heading", { level: 1, name: "Следующий шаг" }),
  ).toBeVisible();

  await button(page, "Отозвать").click();
  await confirm(page, "Отозвать");
  await expect(page.getByText("Доступов нет.")).toBeVisible();
  await student.reload();
  await expect(closed).toBeVisible();

  await button(page, "Заблокировать").click();
  await confirm(page, "Заблокировать");
  await expect(button(page, "Разблокировать")).toBeVisible();
  await student.goto("/ru/dashboard");
  await expect(student).toHaveURL(/\/ru\/login/);
  await button(page, "Разблокировать").click();
  await expect(button(page, "Заблокировать")).toBeVisible();
});

test("statistics: filters live in the address", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/ru/admin/stats?order=desc");
  await expect(page.getByRole("combobox", { name: "Порядок" })).toHaveValue(
    "desc",
  );
  await page
    .getByRole("combobox", { name: "Курс" })
    .selectOption({ label: "Основы JavaScript" });
  await expect(page).toHaveURL(/course=/);
  await expect(page.getByRole("row")).toHaveCount(3);
  for (const path of ["", "/stats", "/users", "/reports"]) {
    await page.goto(`/ru/admin${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBe(0);
  }
});
