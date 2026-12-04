import { expect, test } from "@playwright/test";

const results = "[data-search-results] li";

test("finds a song by its Sinhala title", async ({ page }) => {
  await page.goto("/search/?q=" + encodeURIComponent("සඳ එළිය"));
  await expect(page.locator(results).first()).toContainText("සඳ එළිය");
  await expect(page.locator(results).first()).toContainText("Sanda Eliya");
  await expect(page.locator("[data-search-status]")).toContainText("හමු විය");
});

test("finds a song by its English title and an artist by name", async ({ page }) => {
  await page.goto("/search/");
  const input = page.locator("#search-page");
  await expect(input).toBeFocused();
  await input.fill("eliya");
  await expect(page.locator(results).first()).toContainText("සඳ එළිය");
  await expect(page).toHaveURL(/\?q=eliya$/);
  await input.fill("Rohan");
  await expect(page.locator(results).first()).toContainText("රොහාන් සංගීත ටෙස්ට්");
  await expect(page.locator(results).first()).toContainText("සංගීතඥ");
});

test("does not index lyrics or near-duplicates", async ({ page }) => {
  await page.goto("/search/?q=" + encodeURIComponent("වලාකුළ"));
  await expect(page.locator("[data-search-status]")).not.toBeEmpty();
  const hrefs = await page
    .locator(`${results} a`)
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs).not.toContain("/songs/sanda-eliya/");
  await page.goto("/search/?q=live");
  await expect(page.locator("[data-search-status]")).not.toBeEmpty();
  await expect(page.locator(`${results} a[href="/songs/sanda-eliya-live/"]`)).toHaveCount(0);
});

test("says so when nothing matches", async ({ page }) => {
  await page.goto("/search/?q=zzzqqq");
  await expect(page.locator("[data-search-status]")).toContainText("කිසිවක් හමු නොවීය");
  await expect(page.locator(results)).toHaveCount(0);
});

test("the home search box opens the search page", async ({ page }) => {
  await page.goto("/");
  await page.locator("#home-search").fill("sanda");
  await page.locator("#home-search").press("Enter");
  await expect(page).toHaveURL(/\/search\/\?q=sanda$/);
  await expect(page.locator(results).first()).toBeVisible();
});

test("search page is noindex", async ({ page }) => {
  await page.goto("/search/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
