import { expect, test } from "@playwright/test";

test("report a mistake opens contact with the song filled in", async ({ page }) => {
  await page.goto("/songs/sanda-eliya/");
  await page.getByRole("link", { name: "දෝෂයක් වාර්තා කරන්න" }).click();
  await expect(page).toHaveURL(/\/contact\/\?topic=correction&song=sanda-eliya$/);
  await expect(page.locator("#topic")).toHaveValue("correction");
  await expect(page.locator("#song")).toHaveValue(/\/songs\/sanda-eliya\/$/);
});

test("suggest credits picks the credit topic", async ({ page }) => {
  await page.goto("/songs/1990-nostalgia/");
  await page.getByRole("link", { name: "නිර්මාණකරුවන් යෝජනා කරන්න" }).click();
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
  await page.getByRole("button", { name: "ඊමේල් එකක් ලෙස යවන්න" }).click();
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
    ["අප ගැන", "/about/"],
    ["දත්ත", "/data/"],
    ["සම්බන්ධ වන්න", "/contact/"],
    ["ඉවත් කිරීමේ ඉල්ලීම්", "/takedown/"],
    ["පෞද්ගලිකත්වය", "/privacy/"],
  ]) {
    await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute("href", path);
  }
});
