import { expect, test } from "@playwright/test";
import { stubYouTube } from "./youtube";

test.beforeEach(async ({ page }) => {
  await stubYouTube(page);
});

test("full song shows every credit, the fact line and JSON-LD", async ({ page }) => {
  await page.goto("/songs/sanda-eliya/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("සඳ එළිය");
  for (const label of ["Singer", "Lyrics", "Music", "Album"]) {
    await expect(page.locator(`[data-credit="${label}"]`)).toHaveCount(1);
  }
  await expect(page.locator('[data-credit="Singer"] a')).toHaveCount(2);
  await expect(page.getByText(/SinduHub has \d+ songs sung by/)).toBeVisible();
  await expect(page.getByText(/is sung by/)).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAttribute("lang", "si");
  await expect(page.locator(".lyrics-stanza").first()).toHaveAttribute("lang", "si");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/songs\/sanda-eliya\/$/,
  );
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((els) => els.map((e) => JSON.parse(e.textContent ?? "{}")["@type"]));
  expect(types).toEqual(expect.arrayContaining(["MusicRecording", "BreadcrumbList"]));
});

test("singers-only song leaves the other credit rows out", async ({ page }) => {
  await page.goto("/songs/1990-nostalgia/");
  await expect(page.locator("[data-credit]")).toHaveCount(1);
  await expect(page.locator('[data-credit="Singer"]')).toHaveCount(1);
  await expect(page.locator("main")).not.toContainText(/Unknown|N\/A|undefined|null/);
});

for (const slug of ["short-song", "nameless-melody", "sanda-eliya-live"]) {
  test(`${slug} is noindex with a self canonical`, async ({ page }) => {
    await page.goto(`/songs/${slug}/`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`/songs/${slug}/$`),
    );
  });
}

test("near-duplicate links to its main version", async ({ page }) => {
  await page.goto("/songs/sanda-eliya-live/");
  await page.locator('main a[href="/songs/sanda-eliya/"]').first().click();
  await expect(page).toHaveURL(/\/songs\/sanda-eliya\/$/);
});

test("song with no singer falls back to the letter breadcrumb", async ({ page }) => {
  await page.goto("/songs/nameless-melody/");
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs.getByRole("link", { name: "Sinhala A–Z" })).toBeVisible();
  await expect(page.getByText(/songs sung by/)).toHaveCount(0);
});

test("song page order: title, lyrics, credits, media, more by, actions", async ({ page }) => {
  await page.goto("/songs/sanda-eliya/");
  await expect(page.locator("[data-english-title]")).toHaveText("Sanda Eliya Lyrics");
  const top = (sel: string) =>
    page
      .locator(sel)
      .first()
      .evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const order = [
    "h1",
    "[data-lyrics]",
    "[data-credit]",
    "main figure",
    "#more-by",
    "[data-copyright-note]",
  ];
  const tops = [];
  for (const sel of order) tops.push(await top(sel));
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  await expect(page.getByRole("link", { name: /See all songs by/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Takedown requests" }).first()).toBeVisible();
  await expect(page.locator("[data-copyright-note]")).toContainText("claims no ownership");
});

test("text size buttons change the lyrics and the choice survives a reload", async ({ page }) => {
  await page.goto("/songs/sanda-eliya/");
  const line = page.locator(".lyrics").first();
  const size = () => line.evaluate((el) => getComputedStyle(el).fontSize);
  expect(await size()).toBe("18px");
  await page.getByRole("button", { name: "Larger text" }).click();
  expect(await size()).toBe("21px");
  await expect(page.getByRole("button", { name: "Larger text" })).toBeDisabled();
  await page.reload();
  expect(await size()).toBe("21px");
  await page.getByRole("button", { name: "Smaller text" }).click();
  await page.getByRole("button", { name: "Smaller text" }).click();
  expect(await size()).toBe("16px");
});

test("YouTube shows the thumbnail and plays in the page only after a tap", async ({ page }) => {
  await page.goto("/songs/sanda-eliya/");
  await expect(page.locator("iframe")).toHaveCount(0);
  const thumb = page.locator("[data-youtube-thumb]");
  await expect(thumb).toHaveAttribute("src", "https://i.ytimg.com/vi/Ab00cdEfGh1/hqdefault.jpg");
  await expect(thumb).toHaveAttribute("alt", "");
  const play = page.getByRole("button", { name: "Play video: සඳ එළිය" });
  await play.scrollIntoViewIfNeeded();
  await expect.poll(() => thumb.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(480);
  const box = await play.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await play.hover();
  await expect(
    page.locator('link[rel="preconnect"][href="https://www.youtube-nocookie.com"]'),
  ).toHaveCount(1);
  await play.click();
  const frame = page.locator("iframe");
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute(
    "src",
    /youtube-nocookie\.com\/embed\/Ab00cdEfGh1\?autoplay=1/,
  );
  await expect(thumb).toHaveCount(0);
});

test("a removed video's placeholder thumbnail is dropped", async ({ page }) => {
  await page.unrouteAll();
  await stubYouTube(page, { missing: ["Ab00cdEfGh1"] });
  await page.goto("/songs/sanda-eliya/");
  await page.locator("[data-youtube-play]").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-youtube-thumb]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Play video:/ })).toBeVisible();
});

test("copy puts the lyrics and the page link on the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/songs/sanda-eliya/");
  await page.locator("[data-copy-lyrics]").click();
  await expect(page.locator("[data-pill-status]")).toHaveText("Lyrics copied");
  await expect(page.locator("[data-copy-lyrics] [data-copied-icon]")).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toMatch(/^නුඹ ගඟ අහස එනවා/);
  expect(text).toContain("\n\n");
  expect(text).toMatch(/\/songs\/sanda-eliya\/$/);
});

test("song title uses Abhaya Libre", async ({ page }) => {
  await page.goto("/songs/sanda-eliya/");
  await page.evaluate(() => document.fonts.ready);
  const h1 = page.getByRole("heading", { level: 1 });
  expect(await h1.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Abhaya Libre/);
  expect(await page.evaluate(() => document.fonts.check('700 32px "Abhaya Libre"', "සඳ එළිය"))).toBe(
    true,
  );
});

test("reading pill never sits over the image or video", async ({ page }) => {
  await page.goto("/songs/sanda-eliya/");
  await page.locator("[data-youtube]").scrollIntoViewIfNeeded();
  const [pill, block] = await Promise.all([
    page.locator("[data-reading-pill]").boundingBox(),
    page.locator("[data-lyrics-block]").boundingBox(),
  ]);
  expect(pill!.y + pill!.height).toBeLessThanOrEqual(block!.y + block!.height + 1);
});

test("a song in a collection links to it and has no singer", async ({ page }) => {
  await page.goto("/songs/maname-raja-gee/");
  await expect(page.locator("[data-credit]")).toHaveCount(1);
  const row = page.locator('[data-credit="Collection"]');
  await row.getByRole("link", { name: "වේදිකා නාට්‍ය ගීත" }).click();
  await expect(page).toHaveURL(/\/collections\/stage-drama-songs\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("වේදිකා නාට්‍ය ගීත");
  await expect(page.getByText("3 songs")).toBeVisible();
  await expect(page.locator('main a[href^="/songs/"]')).toHaveCount(3);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test("collections page lists every collection", async ({ page }) => {
  await page.goto("/collections/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Collections");
  await expect(page.locator('main a[href^="/collections/"]')).toHaveCount(2);
});

test("an Unknown singer never shows", async ({ page }) => {
  await page.goto("/songs/nonamaka-gee/");
  await expect(page.locator("body")).not.toContainText("Unknown");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
