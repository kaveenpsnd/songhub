import { expect, test } from "@playwright/test";

test("report a mistake opens contact with the song filled in", async ({ page }) => {
  await page.goto("/songs/sanda-eliya/");
  await page.getByRole("link", { name: "Report a mistake" }).click();
  await expect(page).toHaveURL(/\/contact\/\?topic=correction&song=sanda-eliya$/);
  await expect(page.locator("#topic")).toHaveValue("correction");
  await expect(page.locator("#song")).toHaveValue(/\/songs\/sanda-eliya\/$/);
});

test("suggest credits picks the credit topic", async ({ page }) => {
  await page.goto("/songs/1990-nostalgia/");
  await page.getByRole("link", { name: "Suggest credits" }).click();
  await expect(page.locator("#topic")).toHaveValue("credit");
});

test("contact ignores a song value that is not a slug", async ({ page }) => {
  await page.goto("/contact/?song=" + encodeURIComponent("https://evil.example/"));
  await expect(page.locator("#song")).toHaveValue("");
});

test("without a form service, contact hands the message to the email app", async ({ page }) => {
  await page.goto("/contact/?topic=takedown&song=sanda-eliya");
  const form = page.locator("form[data-contact-form]");
  await expect(form).not.toHaveAttribute("action", /.+/);
  await page.locator("#message").fill("පරීක්ෂණය");
  await page.getByRole("button", { name: "Send as an email" }).click();
  const mailto = decodeURIComponent((await form.getAttribute("data-mailto")) ?? "");
  expect(mailto).toMatch(/^mailto:contact@sinduhub\.com\?subject=Takedown request: http/);
  expect(mailto).toContain("පරීක්ෂණය");
  expect(mailto).toContain("/songs/sanda-eliya/");
});

test("data page offers CSV and JSON without lyrics", async ({ page, request }) => {
  await page.goto("/data/");
  await expect(page.getByRole("link", { name: /CSV/ })).toHaveAttribute(
    "href",
    "/data/sinduhub-songs.csv",
  );
  const json = await (await request.get("/data/sinduhub-songs.json")).json();
  expect(json.length).toBeGreaterThan(100);
  expect(Object.keys(json[0])).not.toContain("lyrics");
  const csv = await (await request.get("/data/sinduhub-songs.csv")).text();
  expect(csv.split("\r\n")[0]).toContain("id,slug,url,title_si");
});

test("footer links reach every site page", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  for (const [name, path] of [
    ["About", "/about/"],
    ["Contact", "/contact/"],
    ["Takedown requests", "/takedown/"],
    ["Privacy policy", "/privacy/"],
    ["Disclaimer", "/disclaimer/"],
  ]) {
    await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute("href", path);
  }
  await expect(footer.getByRole("link", { name: "Data", exact: true })).toHaveCount(0);
  await expect(footer).toContainText(`© ${new Date().getFullYear()} SinduHub`);
});

test("data page is noindex and out of the sitemap", async ({ page, request }) => {
  await page.goto("/data/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  const hubs = await (await request.get("/sitemap-hubs.xml")).text();
  expect(hubs).not.toContain("/data/");
  expect(hubs).toContain("/disclaimer/");
});
