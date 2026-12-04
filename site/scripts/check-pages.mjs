#!/usr/bin/env node
/**
 * Checks every built HTML page in dist/ for the SEO and content rules the
 * site depends on. Exits 1 and lists every problem found.
 *
 *   node scripts/check-pages.mjs dist [--allow-missing=/songs/,/artists/]
 *
 * --allow-missing lets internal links under the given path prefixes point at
 * pages that are not built yet (used while hubs exist but song pages don't).
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { parseHTML } from "linkedom";

const args = process.argv.slice(2);
const distDir = path.resolve(args.find((a) => !a.startsWith("--")) ?? "dist");
const allowMissing = (args.find((a) => a.startsWith("--allow-missing=")) ?? "")
  .replace("--allow-missing=", "")
  .split(",")
  .filter(Boolean);

const SITE = new URL(process.env.SITE_URL ?? "https://sinduhub.com");
const STAGING = ["1", "true", "yes"].includes((process.env.SITE_STAGING ?? "").toLowerCase());
// Song images live in a media folder on the server, outside the build. The
// deploy pipeline checks that each one exists.
const SERVED_OUTSIDE_BUILD = ["/img/songs/"];
const BANNED = [
  /\bundefined\b/,
  /\bnull\b/,
  /\bNaN\b/,
  /\bUnknown\b/i,
  /\bN\/A\b/,
  /\[object Object\]/,
];

/** @type {string[]} */
const problems = [];
const report = (file, message) => problems.push(`${file}: ${message}`);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

/** The public URL path a built file is served at. */
function urlPathOf(file) {
  const rel = "/" + path.relative(distDir, file).split(path.sep).join("/");
  if (rel.endsWith("/index.html")) return rel.slice(0, -"index.html".length);
  return rel;
}

/** Does an internal URL path resolve to a built file? */
function resolves(urlPath) {
  const clean = decodeURIComponent(urlPath.split(/[?#]/)[0]);
  const target = path.join(distDir, clean);
  if (!target.startsWith(distDir)) return false;
  if (clean.endsWith("/")) return existsSync(path.join(target, "index.html"));
  return existsSync(target) && statSync(target).isFile();
}

function findEmpty(value, where) {
  if (value === null) return [`${where} is null`];
  if (value === "") return [`${where} is an empty string`];
  if (Array.isArray(value)) {
    if (value.length === 0) return [`${where} is an empty array`];
    return value.flatMap((v, i) => findEmpty(v, `${where}[${i}]`));
  }
  if (typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => findEmpty(v, `${where}.${k}`));
  }
  return [];
}

if (!existsSync(distDir)) {
  console.error(`No build found at ${distDir}. Run npm run build first.`);
  process.exit(1);
}

const files = walk(distDir);
const htmlFiles = files.filter((f) => f.endsWith(".html"));
const indexable = [];

for (const file of htmlFiles) {
  const rel = path.relative(distDir, file);
  const html = readFileSync(file, "utf-8");
  const { document } = parseHTML(html);
  const urlPath = urlPathOf(file);
  const is404 = rel === "404.html";

  if (document.documentElement.getAttribute("lang") !== "en") report(rel, 'html lang is not "en"');
  const unmarked = unmarkedSinhala(document);
  if (unmarked) report(rel, `Sinhala text not marked lang="si": "${unmarked.slice(0, 40)}"`);

  const h1s = document.querySelectorAll("h1");
  if (h1s.length !== 1) report(rel, `has ${h1s.length} h1 elements, expected 1`);

  const title = document.querySelector("title")?.textContent?.trim();
  if (!title) report(rel, "has no <title>");

  const description = document.querySelector('meta[name="description"]')?.getAttribute("content");
  if (!description?.trim()) report(rel, "has no meta description");

  const robots = document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "";
  const noindex = /noindex/.test(robots);
  if (noindex && robots !== "noindex, follow") {
    report(rel, `robots is "${robots}", expected "noindex, follow"`);
  }
  if (is404 && !noindex) report(rel, "404 page must be noindex");

  const canonicals = document.querySelectorAll('link[rel="canonical"]');
  if (canonicals.length !== 1) {
    report(rel, `has ${canonicals.length} canonical links, expected 1`);
  } else {
    const href = canonicals[0].getAttribute("href") ?? "";
    let canonical;
    try {
      canonical = new URL(href);
    } catch {
      report(rel, `canonical "${href}" is not an absolute URL`);
    }
    if (canonical) {
      if (canonical.origin !== SITE.origin)
        report(rel, `canonical ${href} is not on ${SITE.origin}`);
      if (!canonical.pathname.endsWith("/")) report(rel, `canonical ${href} has no trailing slash`);
      // A page is self-canonical unless it is noindex (near-duplicates point
      // at themselves too; see the build plan).
      if (!is404 && canonical.pathname !== urlPath) {
        report(rel, `canonical ${href} does not point at the page itself (${urlPath})`);
      }
    }
  }
  if (!noindex) indexable.push(urlPath);

  // Placeholder words must never reach a page, in text or attributes.
  // Tags become spaces so words in neighbouring elements stay separate.
  const visible = (document.body?.innerHTML ?? "")
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const attrs = [...document.querySelectorAll("*")].flatMap((el) =>
    [...el.attributes].filter((a) => a.name !== "class" && a.name !== "style").map((a) => a.value),
  );
  for (const pattern of BANNED) {
    if (pattern.test(visible)) report(rel, `text contains ${pattern}`);
    const attr = attrs.find((v) => pattern.test(v));
    if (attr) report(rel, `an attribute contains ${pattern}: "${attr.slice(0, 80)}"`);
  }

  // Empty credit labels: a credit row must name someone (people are always linked).
  for (const credit of document.querySelectorAll("[data-credit]")) {
    const label = credit.getAttribute("data-credit");
    const names = [...credit.querySelectorAll("dd > *")].filter((el) => el.textContent?.trim());
    if (!names.length) report(rel, `credit "${label}" has no linked name`);
    if (label !== "Album" && names.some((el) => el.tagName !== "A")) {
      report(rel, `credit "${label}" has a name that is not linked`);
    }
  }

  // Every internal link and asset must exist in the build.
  for (const el of document.querySelectorAll(
    "a[href], link[href], script[src], img[src], source[src]",
  )) {
    const ref = el.getAttribute("href") ?? el.getAttribute("src") ?? "";
    if (!ref || ref.startsWith("#") || /^(mailto|tel|data|javascript):/.test(ref)) continue;
    let url;
    try {
      url = new URL(ref, SITE.origin + urlPath);
    } catch {
      report(rel, `bad URL "${ref}"`);
      continue;
    }
    if (url.origin !== SITE.origin) continue;
    if (el.getAttribute("rel") === "canonical") continue;
    if (el.tagName === "A" && !url.pathname.endsWith("/") && !/\.[a-z0-9]+$/i.test(url.pathname)) {
      report(rel, `link ${ref} has no trailing slash`);
    }
    const skip = [...allowMissing, ...SERVED_OUTSIDE_BUILD];
    if (!resolves(url.pathname) && !skip.some((p) => url.pathname.startsWith(p))) {
      report(rel, `link to missing file ${url.pathname}`);
    }
  }

  // JSON-LD must parse and leave out empty values instead of writing them.
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent ?? "");
      for (const issue of findEmpty(data, "JSON-LD")) report(rel, issue);
      if (!data["@context"] && !data["@graph"]) report(rel, "JSON-LD has no @context");
    } catch (err) {
      report(rel, `JSON-LD does not parse: ${err.message}`);
    }
  }
}

// Sitemaps arrive with the hub pages. When they exist, check them too.
const sitemapIndex = path.join(distDir, "sitemap-index.xml");
const robotsTxt = existsSync(path.join(distDir, "robots.txt"))
  ? readFileSync(path.join(distDir, "robots.txt"), "utf-8")
  : "";
// A staging build (the review site) must keep every crawler out.
if (STAGING && !/^Disallow: \/$/m.test(robotsTxt)) {
  report("robots.txt", 'staging build does not say "Disallow: /"');
}
if (existsSync(sitemapIndex)) {
  if (!STAGING && !robotsTxt.includes(new URL("/sitemap-index.xml", SITE).href)) {
    report("robots.txt", "does not point to sitemap-index.xml");
  }
  const locs = (xml) =>
    [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const seen = new Map();
  for (const child of locs(readFileSync(sitemapIndex, "utf-8"))) {
    if (!resolves(child)) {
      report("sitemap-index.xml", `lists missing sitemap ${child}`);
      continue;
    }
    for (const page of locs(readFileSync(path.join(distDir, child), "utf-8"))) {
      if (seen.has(page)) report(child, `${page} is also in ${seen.get(page)}`);
      seen.set(page, child);
      if (!indexable.includes(page)) report(child, `${page} is noindex or not built`);
    }
  }
  for (const page of indexable) {
    if (page !== "/404.html" && !seen.has(page))
      report("sitemaps", `indexable page ${page} is in no sitemap`);
  }
}

if (problems.length) {
  console.error(
    `Built-page checks failed (${problems.length} problems in ${htmlFiles.length} pages):`,
  );
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`Built-page checks passed: ${htmlFiles.length} pages, ${files.length} files.`);

/**
 * The interface is English and the page is lang="en", so every piece of
 * Sinhala text (song titles, names, lyrics) must sit inside lang="si".
 * Returns the first visible text that breaks the rule.
 */
function unmarkedSinhala(document) {
  const sinhala = /[\u0D80-\u0DFF]/;
  for (const el of document.body?.querySelectorAll("*") ?? []) {
    if (el.closest("script, style, noscript, template, [hidden]")) continue;
    for (const node of el.childNodes) {
      if (node.nodeType !== 3 || !sinhala.test(node.textContent)) continue;
      if (el.closest("[lang]")?.getAttribute("lang") !== "si") return node.textContent.trim();
    }
  }
  return undefined;
}
