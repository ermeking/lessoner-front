import { test, expect } from "@playwright/test";

// Needs edu-api on :3000 with the demo seed (`pnpm prisma db seed`): track "frontend",
// free course "demo-js" (lessons hello-world, variables), paid course "demo-paid"
// (preview lesson "intro", closed lesson "next-step"). Skipped when the API is not running.
const API = process.env.API_INTERNAL_URL ?? "http://localhost:3000";

test.beforeAll(async () => {
  const up = await fetch(`${API}/api/v1/catalog/tracks`).then(
    (r) => r.ok,
    () => false,
  );
  test.skip(!up, "edu-api with demo data is not running");
});

test("a guest goes from the home page to a free lesson", async ({ page }) => {
  await page.goto("/ru");
  await page.getByRole("link", { name: "Начать бесплатно" }).click();
  await expect(page).toHaveURL(/\/ru\/tracks$/);

  await page.getByRole("link", { name: /Frontend/ }).click();
  await expect(page).toHaveURL(/\/ru\/tracks\/frontend$/);
  await expect(
    page.getByRole("heading", { level: 2, name: "Junior" }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Основы JavaScript/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Основы JavaScript" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Начать", exact: true }).click();
  await expect(page).toHaveURL(/\/ru\/courses\/demo-js\/hello-world$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Привет, мир" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Следующий урок/ }),
  ).toBeVisible();
});

test("a paid course shows the price, no buy button and one free lesson", async ({
  page,
}) => {
  await page.goto("/ru/courses/demo-paid");
  await expect(
    page.getByRole("button", { name: "Скоро в продаже" }),
  ).toBeDisabled();

  await page.getByRole("link", { name: "Прочитать бесплатный урок" }).click();
  await expect(page).toHaveURL(/\/ru\/courses\/demo-paid\/intro$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("a paid lesson without access shows the purchase screen and is not indexed", async ({
  page,
}) => {
  await page.goto("/ru/courses/demo-paid/next-step");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Урок доступен после покупки",
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
});

test("an unknown course answers 404", async ({ page }) => {
  const response = await page.goto("/ru/courses/no-such-course");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: "Страница не найдена" }),
  ).toBeVisible();
});

test("the lesson page has canonical and hreflang links for all languages", async ({
  page,
}) => {
  await page.goto("/ky/courses/demo-js/hello-world");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/ky\/courses\/demo-js\/hello-world$/,
  );
  for (const lang of ["ru", "ky", "en", "x-default"]) {
    await expect(
      page.locator(`link[rel="alternate"][hreflang="${lang}"]`),
    ).toHaveCount(1);
  }
});

test("the course outline is a sidebar on desktop and a slide-over on phones", async ({
  page,
}, testInfo) => {
  await page.goto("/ru/courses/demo-js/hello-world");
  const openOutline = page.getByRole("button", { name: "Содержание курса" });

  if (testInfo.project.name === "mobile-375") {
    await openOutline.click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("link", { name: "Переменные и числа" }).click();
    await expect(page).toHaveURL(/\/variables$/);
    await expect(dialog).toHaveCount(0);
  } else {
    await expect(openOutline).toBeHidden();
    await expect(
      page.getByRole("navigation", { name: "Основы JavaScript" }),
    ).toBeVisible();
  }
});

for (const path of [
  "/ru",
  "/ru/tracks",
  "/ru/courses/demo-js",
  "/ru/courses/demo-js/hello-world",
]) {
  test(`no horizontal scroll on ${path}`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}
