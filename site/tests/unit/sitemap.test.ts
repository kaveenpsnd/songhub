import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd, HOME_CRUMB } from "../../src/lib/breadcrumbs";
import { artistEntries, hubEntries, sitemapIndexXml, urlsetXml } from "../../src/lib/sitemap";
import { fixture } from "./fixture";

const data = fixture();

describe("sitemaps", () => {
  it("list only indexable artist hubs", () => {
    const paths = artistEntries(data).map((e) => e.path);
    expect(paths).toContain("/artists/sunil-perera-test/");
    expect(paths).not.toContain("/artists/saman-one-song-test/");
    expect(paths).toHaveLength(data.artists.filter((a) => a.hub_indexable).length);
  });

  it("list album pages only when the album has one", () => {
    const paths = hubEntries(data).map((e) => e.path);
    expect(paths).toContain("/albums/sanda-gee-test-album/");
    expect(paths).not.toContain("/albums/hiru-gee-test-album/");
  });

  it("include every A–Z page, page 2 included, and no duplicates", () => {
    const paths = hubEntries(data).map((e) => e.path);
    expect(paths).toContain("/a-z/s/2/");
    expect(paths).toContain("/akaradiya/sa/2/");
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("use dates for lastmod", () => {
    for (const e of [...hubEntries(data), ...artistEntries(data)]) {
      if (e.lastmod) expect(e.lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("write absolute URLs", () => {
    const xml = urlsetXml([{ path: "/a-z/", lastmod: "2026-10-01" }], "https://sinduhub.com");
    expect(xml).toContain("<loc>https://sinduhub.com/a-z/</loc><lastmod>2026-10-01</lastmod>");
    expect(sitemapIndexXml(["/sitemap-hubs.xml"], "https://sinduhub.com")).toContain(
      "<loc>https://sinduhub.com/sitemap-hubs.xml</loc>",
    );
  });
});

describe("breadcrumb JSON-LD", () => {
  it("matches the visible crumbs, with the current page last", () => {
    const ld = breadcrumbJsonLd(
      [HOME_CRUMB, { name: "ගායකයෝ", path: "/singers/" }, { name: "සුනිල්" }],
      "/artists/sunil/",
      "https://sinduhub.com",
    );
    expect(ld.itemListElement.map((i) => [i.position, i.name, i.item])).toEqual([
      [1, "මුල් පිටුව", "https://sinduhub.com/"],
      [2, "ගායකයෝ", "https://sinduhub.com/singers/"],
      [3, "සුනිල්", "https://sinduhub.com/artists/sunil/"],
    ]);
  });
});
