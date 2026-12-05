import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, SITE_ROOT } from "./helpers";

const design = readFileSync(path.join(REPO_ROOT, "DESIGN.md"), "utf-8");
const css = readFileSync(path.join(SITE_ROOT, "src/styles/global.css"), "utf-8").toLowerCase();

/** The `light:` and `dark:` colour maps from DESIGN.md's colors block. */
function designColours(theme: "light" | "dark"): Record<string, string> {
  const block = design.slice(
    design.indexOf("colors:"),
    design.indexOf("```", design.indexOf("colors:")),
  );
  const section = block.split(new RegExp(`\\n  ${theme}:\\n`))[1].split(/\n  \w+:\n/)[0];
  return Object.fromEntries(
    [...section.matchAll(/^\s+([\w-]+): "(#[0-9A-Fa-f]{6})"/gm)].map((m) => [
      m[1],
      m[2].toLowerCase(),
    ]),
  );
}

/** Variable values in the CSS block that starts with `selector`. */
function cssVars(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]),
  );
}

describe("design tokens match DESIGN.md", () => {
  const light = designColours("light");
  const dark = designColours("dark");

  it("reads every colour from DESIGN.md", () => {
    expect(Object.keys(light)).toHaveLength(12);
    expect(Object.keys(dark)).toHaveLength(12);
  });

  it("light theme", () => {
    expect(cssVars(":root {")).toEqual(light);
  });

  it("dark theme, chosen with the toggle", () => {
    expect(cssVars(':root[data-theme="dark"]')).toEqual(dark);
  });

  it("dark theme, from the device setting", () => {
    expect(cssVars(':root:not([data-theme="light"])')).toEqual(dark);
  });

  it("footer bar colours, the same in both themes", () => {
    for (const name of ["footer-bar", "on-footer-bar", "on-footer-bar-variant"]) {
      const value = design.match(new RegExp(`\\n  ${name}: "(#[0-9A-Fa-f]{6})"`))?.[1];
      expect(value, name).toBeDefined();
      expect(css).toContain(`--${name}: ${value?.toLowerCase()};`);
    }
  });

  it("body text is 17px and credits 15px", () => {
    expect(css).toContain("--text-body-md: 17px");
    expect(css).toContain("--text-body-sm: 15px");
    expect(css).toContain("--text-lyrics: 18px");
  });
});
