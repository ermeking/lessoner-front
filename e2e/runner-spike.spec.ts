import { test, expect } from "@playwright/test";

// WEB-07: the isolation self-check from the dev page must be green in Chromium.
// Firefox, Safari and phones are checked by hand on the same page (docs/runner-spike.md).
test("the sandbox isolation self-check passes", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/ru/dev/runner-spike");
  await page.getByRole("button", { name: "Run all checks" }).click();
  await expect(page.getByTestId("verdict")).toBeVisible({ timeout: 45_000 });

  const failed = await page
    .locator('[data-testid^="check-"][data-ok="false"]')
    .allTextContents();
  expect(failed, failed.join("\n")).toEqual([]);
  await expect(page.getByTestId("verdict")).toHaveText("PASS");
});
