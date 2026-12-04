import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SITE_ROOT } from "./helpers";

const script = path.join(SITE_ROOT, "scripts/check-pages.mjs");

function page(canonical: string, body: string, head = ""): string {
  return `<!doctype html><html lang="en"><head><title>T</title><meta name="description" content="d">
<link rel="canonical" href="https://sinduhub.com${canonical}">${head}</head><body>${body}</body></html>`;
}

function check(files: Record<string, string>, ...flags: string[]) {
  const dir = mkdtempSync(path.join(tmpdir(), "sinduhub-dist-"));
  for (const [name, html] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    writeFileSync(path.join(dir, name), html);
  }
  const run = spawnSync("node", [script, dir, ...flags], { encoding: "utf-8" });
  return { ok: run.status === 0, output: run.stdout + run.stderr };
}

const notFound = page("/404/", "<h1>404</h1>", '<meta name="robots" content="noindex, follow">');

describe("check-pages", () => {
  it("passes a clean site", () => {
    const result = check({ "index.html": page("/", "<h1>Home</h1>"), "404.html": notFound });
    expect(result.output).toContain("passed");
    expect(result.ok).toBe(true);
  });

  it("catches placeholder words, a second h1 and a missing link", () => {
    const result = check({
      "index.html": page("/", '<h1>A</h1><h1>B</h1><p>Unknown</p><a href="/songs/x/">x</a>'),
      "404.html": notFound,
    });
    expect(result.ok).toBe(false);
    expect(result.output).toMatch(/2 h1 elements/);
    expect(result.output).toMatch(/Unknown/);
    expect(result.output).toMatch(/missing file \/songs\/x\//);
  });

  it("allows links to pages that are not built yet when asked", () => {
    const files = {
      "index.html": page("/", '<h1>A</h1><a href="/songs/x/">x</a>'),
      "404.html": notFound,
    };
    expect(check(files, "--allow-missing=/songs/").ok).toBe(true);
  });

  it("catches a canonical that points elsewhere and a credit with no name", () => {
    const result = check({
      "index.html": page("/", "<h1>A</h1>"),
      "a/index.html": page("/b/", '<h1>A</h1><div data-credit="Singer"></div>'),
      "404.html": notFound,
    });
    expect(result.output).toMatch(/does not point at the page itself/);
    expect(result.output).toMatch(/credit "Singer" has no linked name/);
  });

  it("catches Sinhala text that is not marked lang=si", () => {
    const result = check({
      "index.html": page("/", '<h1>Home</h1><p>Sung by <span lang="si">සුනිල්</span></p>'),
      "a/index.html": page("/a/", "<h1>සඳ එළිය</h1>"),
      "404.html": notFound,
    });
    expect(result.output).toMatch(/a\/index\.html: Sinhala text not marked lang="si": "සඳ එළිය"/);
    expect(result.output).not.toMatch(/^\s*- index\.html/m);
  });

  it("catches empty values in JSON-LD", () => {
    const ld =
      '<script type="application/ld+json">{"@context":"https://schema.org","name":""}</script>';
    const result = check({ "index.html": page("/", "<h1>A</h1>", ld), "404.html": notFound });
    expect(result.output).toMatch(/JSON-LD.name is an empty string/);
  });

  it("requires the 404 page to be noindex", () => {
    const result = check({
      "index.html": page("/", "<h1>A</h1>"),
      "404.html": page("/404/", "<h1>x</h1>"),
    });
    expect(result.output).toMatch(/404 page must be noindex/);
  });

  it("catches an unlinked credit name but allows an album without a page", () => {
    const credits = (label: string, inner: string) =>
      `<dl><div data-credit="${label}"><dt>${label}</dt><dd>${inner}</dd></div></dl>`;
    const result = check({
      "index.html": page("/", `<h1>A</h1>${credits("Singer", "<span>සුනිල්</span>")}`),
      "b/index.html": page("/b/", `<h1>B</h1>${credits("Album", "<span>Album</span>")}`),
      "404.html": notFound,
    });
    expect(result.output).toMatch(/credit "Singer" has a name that is not linked/);
    expect(result.output).not.toMatch(/Album/);
  });
});
