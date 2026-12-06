import path from "node:path";
import type { Page } from "@playwright/test";

const fixtures = path.resolve(import.meta.dirname, "../fixtures/youtube");

/**
 * Never reach YouTube from a test. The player iframe gets an empty page, and
 * thumbnails get a local picture (or YouTube's 120 × 90 "no video" placeholder
 * for the ids in `missing`).
 */
export async function stubYouTube(page: Page, { missing = [] as string[] } = {}) {
  await page.route(/youtube/, (route) => route.fulfill({ body: "" }));
  await page.route(/^https:\/\/i\.ytimg\.com\//, (route) => {
    const gone = missing.some((id) => route.request().url().includes(`/vi/${id}/`));
    return route.fulfill({
      status: gone ? 404 : 200,
      path: path.join(fixtures, gone ? "missing.jpg" : "hqdefault.jpg"),
      contentType: "image/jpeg",
    });
  });
}
