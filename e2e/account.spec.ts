import { expect, test, type Locator, type Page } from "@playwright/test";
import { newEmail, PASSWORD, registerByApi, requireApi } from "./helpers";

// One project is enough, and /auth/* allows only 10 requests a minute from one address.
test.beforeEach(({}, testInfo) => {
  test.skip(
    testInfo.project.name !== "mobile-375",
    "checked on the phone width",
  );
});
test.beforeAll(requireApi);

const menu = (page: Page) =>
  page.getByRole("button", { name: /Меню аккаунта/ });
const field = (page: Page | Locator, name: string) =>
  page.getByLabel(name, { exact: true });

async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBe(0);
}

test("sign up → dashboard → log out → log in again", async ({ page }) => {
  const email = newEmail();
  await page.goto("/ru");
  await page.getByRole("link", { name: "Войти" }).click();
  await page.getByRole("link", { name: "Нет аккаунта? Регистрация" }).click();
  await expect(page).toHaveURL(/\/ru\/register$/);
  await noOverflow(page);

  await field(page, "Имя").fill("Айбек");
  await field(page, "Email").fill(email);
  await field(page, "Пароль").fill(PASSWORD);
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await expect(page).toHaveURL(/\/ru\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Здравствуйте, Айбек!" }),
  ).toBeVisible();

  await menu(page).click();
  await expect(page.getByRole("menuitem", { name: "Админка" })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Выйти" }).click();
  await expect(page).toHaveURL(/\/ru$/);
  await page.getByRole("link", { name: "Войти" }).click();

  await field(page, "Email").fill(email);
  await field(page, "Пароль").fill("wrong-password");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByText("Неверный email или пароль.")).toBeVisible();
  await field(page, "Пароль").fill(PASSWORD);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page).toHaveURL(/\/ru\/dashboard$/);
  await expect(menu(page)).toBeVisible();
});

test("form errors: empty fields, bad email, short password, taken email", async ({
  page,
}) => {
  const taken = await registerByApi(page);
  await page.context().clearCookies();
  await page.goto("/ru/register");
  const submit = page.getByRole("button", { name: "Создать аккаунт" });
  await submit.click();
  await expect(page.getByText("Обязательное поле")).toHaveCount(3);

  await field(page, "Имя").fill("А");
  await field(page, "Email").fill("nope");
  await field(page, "Пароль").fill("short");
  await submit.click();
  await expect(page.getByText("Неверный формат email")).toBeVisible();
  await expect(page.getByText("Минимум символов: 8")).toBeVisible();

  await field(page, "Email").fill(taken);
  await field(page, "Пароль").fill(PASSWORD);
  await submit.click();
  await expect(page.getByText("Этот email уже зарегистрирован.")).toBeVisible();
});

test("closed sections send a guest to login and bring him back", async ({
  page,
}) => {
  await page.goto("/ru/profile");
  await expect(page).toHaveURL(/\/ru\/login\?next=%2Fprofile$/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );

  const email = await registerByApi(page);
  await page.context().clearCookies();
  await field(page, "Email").fill(email);
  await field(page, "Пароль").fill(PASSWORD);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page).toHaveURL(/\/ru\/profile$/);

  // Signed in: the login page is not needed, and a foreign address in `next` is ignored.
  await page.goto("/ru/login?next=//evil.example");
  await expect(page).toHaveURL(/\/ru\/dashboard$/);
  // The admin panel does not exist for a student.
  expect((await page.goto("/ru/admin"))?.status()).toBe(404);
});

test("profile: name, language, password, all devices", async ({
  page,
  browser,
}) => {
  const email = await registerByApi(page);
  await page.goto("/ru/profile");
  await noOverflow(page);
  await expect(page.getByText("Email ещё не подтверждён.")).toBeVisible();

  // The menu appears after hydration: text typed before it would be mixed with the old value.
  await expect(menu(page)).toBeVisible();
  await field(page, "Имя").fill("Бермет");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByText("Сохранено")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Меню аккаунта: Бермет" }),
  ).toBeVisible();

  await page.getByLabel("Язык интерфейса").selectOption("en");
  await expect(page).toHaveURL(/\/en\/profile$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Profile" }),
  ).toBeVisible();
  // The switcher in the header writes the profile too.
  await page.getByRole("link", { name: "ru", exact: true }).click();
  await expect(page).toHaveURL(/\/ru\/profile$/);
  await expect
    .poll(
      async () =>
        (
          (await (await page.request.get("/api/v1/auth/me")).json()) as {
            locale: string;
          }
        ).locale,
    )
    .toBe("ru");

  const save = page.getByRole("button", { name: "Сохранить пароль" });
  // The section about deleting the account has a field with the same label below.
  const current = field(page, "Текущий пароль").first();
  await current.fill("wrong-password");
  await field(page, "Новый пароль").fill("another-horse-2");
  await save.click();
  await expect(page.getByText("Неверный email или пароль.")).toHaveCount(0);
  await expect(page.getByText("Текущий пароль неверный.")).toBeVisible();
  await current.fill(PASSWORD);
  await save.click();
  await expect(page.getByText("Пароль сохранён.")).toBeVisible();
  await expect(field(page, "Новый пароль")).toHaveValue("");

  const other = await browser.newContext({ baseURL: "http://localhost:3001" });
  const login = await other.request.post("/api/v1/auth/login", {
    headers: { Origin: "http://localhost:3001" },
    data: { email, password: "another-horse-2" },
  });
  expect(login.status()).toBe(200);
  await page.getByRole("button", { name: "Выйти со всех устройств" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Выйти" })
    .click();
  await expect(page).toHaveURL(/\/ru\/login$/);
  expect((await other.request.get("/api/v1/auth/me")).status()).toBe(401);
  await other.close();
});

test("deletes the account: asks for the password and for a confirmation", async ({
  page,
}) => {
  const email = await registerByApi(page);
  await page.goto("/ru/profile");
  const section = page.locator("section", {
    has: page.getByRole("heading", { name: "Удаление аккаунта" }),
  });
  const ask = section.getByRole("button", { name: "Удалить аккаунт" });
  const confirm = page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Удалить навсегда" });

  await ask.click();
  await expect(section.getByText("Обязательное поле")).toBeVisible();
  await field(section, "Текущий пароль").fill("wrong-password");
  await ask.click();
  await confirm.click();
  await expect(section.getByText("Текущий пароль неверный.")).toBeVisible();

  await field(section, "Текущий пароль").fill(PASSWORD);
  await ask.click();
  await confirm.click();
  await expect(page).toHaveURL(/\/ru$/);
  await expect(page.getByRole("link", { name: "Войти" })).toBeVisible();
  const login = await page.request.post("/api/v1/auth/login", {
    headers: { Origin: "http://localhost:3001" },
    data: { email, password: PASSWORD },
  });
  expect(login.status()).toBe(401);
});

test("links from letters: a used link is explained", async ({ page }) => {
  await page.goto("/ru/verify-email?token=nope");
  await page.getByRole("button", { name: "Подтвердить email" }).click();
  await expect(
    page.getByText("Ссылка устарела или уже использована."),
  ).toBeVisible();

  await page.goto("/ru/reset-password?token=nope");
  await field(page, "Новый пароль").fill(PASSWORD);
  await page.getByRole("button", { name: "Сохранить пароль" }).click();
  await expect(
    page.getByText("Ссылка устарела или уже использована."),
  ).toBeVisible();

  await page.goto("/ru/forgot-password");
  await field(page, "Email").fill(newEmail());
  await page.getByRole("button", { name: "Отправить ссылку" }).click();
  await expect(
    page.getByText(/письмо со ссылкой уже отправлено/),
  ).toBeVisible();
});

test("an error on the way back from Google is shown", async ({ page }) => {
  // The API sends the browser to an address without a language; here the browser speaks English.
  await page.goto("/login?error=OAUTH_FAILED");
  await expect(page).toHaveURL(/\/en\/login\?error=OAUTH_FAILED$/);
  await expect(page.getByText(/Could not log in with Google/)).toBeVisible();
});
