import { test } from "@playwright/test";
import { PAGES } from "./pages";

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
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: `test-results/screenshots/${name}-${width}-${theme}.png`,
          fullPage: true,
        });
      });
    }
  }
}
