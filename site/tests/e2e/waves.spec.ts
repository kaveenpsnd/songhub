import { expect, test } from "@playwright/test";

// tests/fixtures/waves.json releases wave-1 and wave-2, and holds ra-wessa back in wave-3.
test("a song in an unreleased wave is built but noindex", async ({ page }) => {
  const response = await page.goto("/songs/ra-wessa/");
  expect(response?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await page.goto("/songs/sanda-eliya/");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test("the sitemap index lists one song sitemap per released wave", async ({ request }) => {
  const index = await (await request.get("/sitemap-index.xml")).text();
  expect(index).toContain("/sitemap-songs-wave-1.xml");
  expect(index).toContain("/sitemap-songs-wave-2.xml");
  expect(index).not.toContain("wave-3");
  const wave1 = await (await request.get("/sitemap-songs-wave-1.xml")).text();
  expect(wave1).toContain("/songs/sanda-eliya/</loc><lastmod>2026-01-01</lastmod>");
  expect(wave1).not.toContain("/songs/ra-wessa/");
});

test("song pages carry no invented dates", async ({ page }) => {
  await page.goto("/songs/sanda-eliya/");
  const ld = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((els) => els.map((e) => e.textContent ?? "").join(""));
  expect(ld).not.toMatch(/datePublished|dateModified/);
});
