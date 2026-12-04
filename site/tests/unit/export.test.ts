import { describe, expect, it } from "vitest";
import { EXPORT_COLUMNS, exportRows, toCsv } from "../../src/lib/export";
import { fixture } from "./fixture";

const data = fixture();
const rows = exportRows(data, "https://sinduhub.com");

describe("data export", () => {
  it("has one row per song with titles and credits, never lyrics", () => {
    expect(rows).toHaveLength(data.songs.length);
    for (const r of rows) expect(Object.keys(r)).toEqual(EXPORT_COLUMNS);
    const row = rows.find((r) => r.slug === "sanda-eliya")!;
    expect(row).toMatchObject({
      url: "https://sinduhub.com/songs/sanda-eliya/",
      title_si: "සඳ එළිය",
      singers: "Sunil Perera Test; Nirosha Kumari Test",
      singers_si: "සුනිල් පෙරේරා ටෙස්ට්; නිරෝෂා කුමාරි ටෙස්ට්",
      lyricist: "Premasiri Writer Test",
      album: "Sanda Gee Test Album",
    });
    const lyrics = data.songs[0].lyrics.split("\n")[0];
    expect(JSON.stringify(rows)).not.toContain(lyrics);
  });

  it("names the collection", () => {
    expect(rows.find((r) => r.slug === "maname-raja-gee")?.collections).toBe("Stage Drama Songs");
  });

  it("leaves missing credits empty rather than filling them in", () => {
    const row = rows.find((r) => r.slug === "nameless-melody")!;
    expect(row.singers).toBe("");
    expect(row.composer).toBe("");
  });

  it("writes valid CSV with a BOM and quoted cells", () => {
    const csv = toCsv([{ ...rows[0], title_en: 'A "quoted", title', album: "line\nbreak" }]);
    expect(csv.startsWith("﻿id,slug,url,")).toBe(true);
    expect(csv).toContain('"A ""quoted"", title"');
    expect(csv).toContain('"line\nbreak"');
    expect(csv.endsWith("\r\n")).toBe(true);
  });
});
