import { expect, test } from "@playwright/test";
import { PAGES } from "./pages";
import { stubYouTube } from "./youtube";

for (const { name, path } of PAGES) {
  test(`${name}: one heading, no sideways scroll, no small tap targets, no errors`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().includes("404")) errors.push(msg.text());
    });
    await stubYouTube(page);
    await page.goto(path);
    await expect(page.locator("h1")).toHaveCount(1);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(0);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("a, button")]
        .filter((el) => el.offsetParent !== null && !el.classList.contains("sr-only"))
        .filter((el) => {
          const box = el.getBoundingClientRect();
          return box.width < 44 || box.height < 44;
        })
        .map((el) => el.textContent?.trim()),
    );
    expect(small, "links or buttons under 44px").toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("artist page shows each role, chips and a breadcrumb back to its hub", async ({ page }) => {
  await page.goto("/artists/sunil-perera-test/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("සුනිල් පෙරේරා ටෙස්ට්");
  await expect(page.getByRole("heading", { name: /Songs sung/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Lyrics written/ })).toBeVisible();
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs.getByRole("link", { name: "Singers" })).toHaveAttribute("href", "/singers/");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test("artist with one indexable song is noindex", async ({ page }) => {
  await page.goto("/artists/saman-one-song-test/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
});

test("role hub links every singer", async ({ page }) => {
  await page.goto("/singers/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Singers");
  await expect(page.locator('main a[href^="/artists/"]')).toHaveCount(10);
});

test("A–Z letter pages paginate with clean URLs", async ({ page }) => {
  await page.goto("/sinhala-a-z/sa/");
  await expect(page.locator("main ul.rounded-md > li")).toHaveCount(100);
  await page.getByRole("link", { name: "Next →" }).click();
  await expect(page).toHaveURL(/\/sinhala-a-z\/sa\/2\/$/);
  await expect(page.getByRole("link", { name: "← Previous" })).toHaveAttribute(
    "href",
    "/sinhala-a-z/sa/",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://sinduhub.com/sinhala-a-z/sa/2/",
  );
});

test("home links to both A–Z indexes and the role hubs", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/sinhala-a-z/sa/"]').first()).toBeVisible();
  await expect(page.locator('a[href="/a-z/s/"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/lyricists/"]')).toBeVisible();
});
