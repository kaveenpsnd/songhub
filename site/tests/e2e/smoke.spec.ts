import { expect, test, type Page } from "@playwright/test";

/** Collects console errors and failed requests for the whole test. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("requestfailed", (req) => errors.push(`failed: ${req.url()}`));
  return errors;
}

async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(0);
}

test.describe("home", () => {
  test("renders the heading and featured songs without errors", async ({ page }) => {
    const errors = watchErrors(page);
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Your Home for Sinhala Song Lyrics",
    );
    await expect(page.locator("#featured + ul > li")).toHaveCount(8);
    await noHorizontalScroll(page);
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("loads the self-hosted Sinhala fonts", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (req) => {
      if (!req.url().startsWith("http://localhost")) external.push(req.url());
    });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() => ({
      body: document.fonts.check('17px "Noto Sans Sinhala Variable"', "සිංහල"),
      latin: document.fonts.check('17px "Noto Sans Variable"', "SinduHub"),
    }));
    // Abhaya Libre is only used for song titles, checked with the song page.
    expect(loaded).toEqual({ body: true, latin: true });
    expect(external, "requests to other sites").toEqual([]);
  });

  test("every link and button is at least 44 × 44px", async ({ page }) => {
    await page.goto("/");
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("a, button")]
        .filter((el) => el.offsetParent !== null && !el.classList.contains("sr-only"))
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.width < 44 || box.height < 44)
        .map(
          ({ el, box }) =>
            `${el.textContent?.trim() || el.getAttribute("aria-label")} ${Math.round(box.width)}×${Math.round(box.height)}`,
        ),
    );
    expect(small).toEqual([]);
  });
});

test.describe("theme", () => {
  test("follows the device setting", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 20, 19)");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(250, 247, 242)");
  });

  test("the toggle switches theme and is remembered", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const toggle = page.locator("[data-theme-toggle]");
    await expect(toggle).toHaveAttribute("aria-label", "Switch to dark theme");
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 20, 19)");
    await expect(toggle).toHaveAttribute("aria-label", "Switch to light theme");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 20, 19)");
  });
});

test("unknown pages get the 404 page", async ({ page }) => {
  const errors = watchErrors(page);
  const response = await page.goto("/no-such-page/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await noHorizontalScroll(page);
  expect(errors.filter((e) => !e.includes("404"))).toEqual([]);
});
