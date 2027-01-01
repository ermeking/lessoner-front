import { expect, test } from "@playwright/test";

const LOCALES = ["ru", "ky", "en"] as const;
type Locale = (typeof LOCALES)[number];

const TITLES: Record<string, Record<Locale, string>> = {
  about: { ru: "О проекте", ky: "Долбоор жөнүндө", en: "About" },
  faq: { ru: "Вопросы и ответы", ky: "Суроолор жана жооптор", en: "FAQ" },
  terms: {
    ru: "Пользовательское соглашение",
    ky: "Колдонуучу келишими",
    en: "Terms of use",
  },
  privacy: {
    ru: "Политика конфиденциальности",
    ky: "Купуялык саясаты",
    en: "Privacy policy",
  },
};

test.describe("static pages", () => {
  for (const [slug, titles] of Object.entries(TITLES)) {
    for (const locale of LOCALES) {
      test(`/${locale}/${slug}: title, text, no horizontal scroll`, async ({
        page,
      }) => {
        const response = await page.goto(`/${locale}/${slug}`);
        expect(response?.status()).toBe(200);

        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
          titles[locale],
        );
        await expect(page).toHaveTitle(new RegExp(titles[locale]));
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page.locator("article .prose-content")).not.toBeEmpty();

        // 375 px project included: the page must not be wider than the screen.
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  }

  // Google Play asks for an address where the way to delete an account is described.
  test("the privacy policy has a section about deleting the account", async ({
    page,
  }) => {
    await page.goto("/en/privacy#deleting-your-account");
    await expect(page.locator("#deleting-your-account")).toBeInViewport();
    await expect(
      page.locator("article").getByRole("link", { name: "profile" }),
    ).toHaveAttribute("href", /\/profile$/);
  });

  test("the footer links lead to the pages and keep the language", async ({
    page,
  }) => {
    await page.goto("/en/about");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link")).toHaveCount(4);

    await footer.getByRole("link", { name: TITLES.faq.en }).click();
    await expect(page).toHaveURL(/\/en\/faq$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      TITLES.faq.en,
    );
  });

  test("footer links are big enough to tap", async ({ page }) => {
    await page.goto("/ru/about");
    const links = page.getByRole("contentinfo").getByRole("link");
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("canonical and hreflang point to the page in every language", async ({
    page,
  }) => {
    await page.goto("/ky/faq");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/ky\/faq$/,
    );
    for (const locale of LOCALES) {
      await expect(
        page.locator(`link[rel="alternate"][hreflang="${locale}"]`),
      ).toHaveAttribute("href", new RegExp(`/${locale}/faq$`));
    }
    await expect(
      page.locator('link[rel="alternate"][hreflang="x-default"]'),
    ).toHaveAttribute("href", /\/ru\/faq$/);
  });

  test("the page is readable in the dark theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/ru/privacy");
    await expect(page.locator("html")).toHaveClass(/dark/);
    const background = await page
      .locator("body")
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    const [r, g, b] = background.match(/\d+(\.\d+)?/g)!.map(Number);
    expect((r + g + b) / 3).toBeLessThan(80);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("404 page", () => {
  const CASES: [string, Locale, string][] = [
    ["/ru/no-such-page", "ru", "Страница не найдена"],
    ["/ky/no-such-page", "ky", "Бет табылган жок"],
    ["/en/a/b/c", "en", "Page not found"],
  ];

  for (const [path, locale, text] of CASES) {
    test(`${path}: status 404, text in the language, site layout`, async ({
      page,
    }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("contentinfo")).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/,
      );
    });
  }

  test("the way back leads to the home page of the language", async ({
    page,
  }) => {
    await page.goto("/en/no-such-page");
    await page.getByRole("link", { name: "Back to home" }).click();
    await expect(page).toHaveURL(/\/en\/?$/);
  });
});

test.describe("icons and social image", () => {
  test("favicon, SVG icon and Apple icon are served", async ({
    page,
    request,
  }) => {
    await page.goto("/ru/about");
    for (const selector of [
      'link[rel="icon"][href*="icon.svg"]',
      'link[rel="icon"][href*="favicon.ico"]',
      'link[rel="apple-touch-icon"]',
    ]) {
      await expect(page.locator(selector).first()).toHaveCount(1);
    }
    const svg = await request.get("/icon.svg");
    expect(svg.status()).toBe(200);
    expect(svg.headers()["content-type"]).toContain("image/svg+xml");
    expect((await request.get("/favicon.ico")).status()).toBe(200);
  });

  test("Open Graph image is set and is a real picture", async ({
    page,
    request,
  }) => {
    await page.goto("/ru/about");
    const og = page.locator('meta[property="og:image"]');
    await expect(og).toHaveCount(1);
    const url = new URL((await og.getAttribute("content"))!);
    const image = await request.get(url.pathname);
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toContain("image/png");
  });
});
