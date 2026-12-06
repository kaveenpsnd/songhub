import { expect, test } from "@playwright/test";
import { PAGES } from "./pages";
import { stubYouTube } from "./youtube";

// Full-page screenshots of every page type for the ui-reviewer agent and PRs.
// Saved to test-results/screenshots/{page}-{width}-{theme}.png.
const WIDTHS = [390, 768, 1440];
const THEMES = ["light", "dark"] as const;

for (const { name, path } of PAGES) {
  for (const width of WIDTHS) {
    for (const theme of THEMES) {
      test(`${name} ${width} ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: theme });
        await stubYouTube(page);
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        if (path.includes("?q=")) {
          await expect(page.locator("[data-search-status]")).toContainText("found");
        }
        // Grow the viewport to the whole page so sticky parts (the reading pill)
        // sit where a reader sees them at rest, not pinned 900px down the page.
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.setViewportSize({ width, height });
        // The lazy YouTube thumbnail starts once the page is in view.
        await page.waitForFunction(() =>
          [...document.querySelectorAll<HTMLImageElement>("[data-youtube-thumb]")].every(
            (img) => img.complete,
          ),
        );
        await page.screenshot({
          path: `test-results/screenshots/${name}-${width}-${theme}.png`,
          fullPage: true,
        });
      });
    }
  }
}
