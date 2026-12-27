import { expect, test, type Page } from "@playwright/test";

export const API = process.env.API_INTERNAL_URL ?? "http://localhost:3000";
export const PASSWORD = "correct-horse-1";

/** Skips the file when edu-api with the demo seed is not running. */
export async function requireApi() {
  const up = await fetch(`${API}/api/v1/catalog/tracks`).then(
    (r) => r.ok,
    () => false,
  );
  test.skip(!up, "edu-api with demo data is not running");
}

let counter = 0;
export const newEmail = () =>
  `e2e-${Date.now()}-${process.pid}-${counter++}@example.com`;

/** A new student, signed in in the context of the page, without filling the form. */
export async function registerByApi(page: Page, name = "Айбек") {
  const email = newEmail();
  // /auth/* allows 10 requests a minute from one address, and all the tests share it.
  await expect(async () => {
    const response = await page.request.post("/api/v1/auth/register", {
      headers: { Origin: "http://localhost:3001" },
      data: { name, email, password: PASSWORD, locale: "ru" },
    });
    expect(response.status(), await response.text()).toBe(201);
  }).toPass({ intervals: [5_000], timeout: 70_000 });
  return email;
}

/** The administrator of the demo seed: ADMIN_EMAIL and ADMIN_PASSWORD from .env.example of edu-api. */
export async function loginAsAdmin(page: Page) {
  await expect(async () => {
    const response = await page.request.post("/api/v1/auth/login", {
      headers: { Origin: "http://localhost:3001" },
      data: {
        email: process.env.ADMIN_EMAIL ?? "admin@example.com",
        password: process.env.ADMIN_PASSWORD ?? "change-me-please",
      },
    });
    expect(response.status(), await response.text()).toBe(200);
  }).toPass({ intervals: [5_000], timeout: 70_000 });
}
