import { expect, test } from "@playwright/test";

test("desktop header shows the logo, menu and search bar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/singers/");
  const header = page.locator("header");
  await expect(header.getByRole("img", { name: "SinduHub" })).toBeVisible();
  const nav = header.getByRole("navigation", { name: "Main" });
  for (const [name, path] of [
    ["Singers", "/singers/"],
    ["Composers", "/composers/"],
    ["Lyricists", "/lyricists/"],
    ["Collections", "/collections/"],
  ]) {
    await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("href", path);
  }
  await expect(nav.getByRole("link", { name: "Singers" })).toHaveAttribute("aria-current", "page");
  await expect(header.getByRole("link", { name: "Menu" })).toBeHidden();
});

test("phone menu opens full screen and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
  await page.getByRole("link", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("link", { name: "Lyricists" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Close menu" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

for (const width of [390, 1440]) {
  test(`header search opens a full-screen search at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/about/");
    await page.locator("header [data-search-open]:visible").click();
    const panel = page.getByRole("dialog", { name: "Search" });
    await expect(panel).toBeVisible();
    const input = panel.getByRole("searchbox");
    await expect(input).toBeFocused();
    await input.fill("eliya");
    await expect(panel.locator("[data-panel-results] li").first()).toContainText("සඳ එළිය");
    await expect(page).toHaveURL(/\/about\/$/);
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(panel).toBeHidden();
  });
}

test("the back button closes the search panel and stays on the page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/about/");
  await page.locator("header [data-search-open]:visible").click();
  const panel = page.getByRole("dialog", { name: "Search" });
  await expect(panel).toBeVisible();
  await page.goBack();
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/\/about\/$/);
});
