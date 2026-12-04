import { describe, expect, it } from "vitest";
import {
  groupByLetter,
  LETTERS,
  letterOf,
  letterPath,
  pageOf,
  PAGE_SIZE,
  SINHALA_LETTERS,
} from "../../src/lib/letters";
import type { Song } from "../../src/lib/schema";
import { fixture } from "./fixture";

const song = (over: Partial<Song>): Song => ({
  id: over.slug ?? "x",
  slug: "x",
  lyrics: "",
  lyrics_line_count: 0,
  index: true,
  completeness_score: 0,
  ...over,
});

describe("Sinhala letters", () => {
  it("are in alphabet order with unique romanised keys", () => {
    const labels = SINHALA_LETTERS.map((l) => l.label);
    expect(labels).toEqual([...labels].sort());
    expect(labels[0]).toBe("අ");
    expect(labels).toContain("ඥ");
    const keys = LETTERS.si.map((l) => l.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) expect(key).toMatch(/^[a-z0-9-]+$/);
  });
});

describe("letterOf", () => {
  it("files songs by their first letter in each script", () => {
    const s = song({ first_letter_en: "K", first_letter_si: "ක" });
    expect(letterOf(s, "en")).toEqual({ label: "K", key: "k" });
    expect(letterOf(s, "si")).toEqual({ label: "ක", key: "ka" });
  });

  it("puts titles with no letter in 0–9 or වෙනත්", () => {
    const s = song({ first_letter_en: "#", first_letter_si: "#" });
    expect(letterOf(s, "en").key).toBe("0-9");
    expect(letterOf(s, "si").key).toBe("other");
  });
});

describe("groupByLetter", () => {
  const { songs } = fixture();

  it("covers every song exactly once, in each script", () => {
    for (const script of ["en", "si"] as const) {
      const groups = groupByLetter(songs, script);
      const all = groups.flatMap((g) => g.songs.map((s) => s.id));
      expect(all.sort()).toEqual(songs.map((s) => s.id).sort());
    }
  });

  it("keeps alphabet order and leaves out empty letters", () => {
    const groups = groupByLetter(songs, "si");
    const order = LETTERS.si.map((l) => l.key);
    const keys = groups.map((g) => g.key);
    expect(keys).toEqual([...keys].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
    expect(groups.every((g) => g.songs.length > 0)).toBe(true);
  });

  it("sorts titles with Sinhala collation and numbers in order", () => {
    const sa = groupByLetter(songs, "si").find((g) => g.key === "sa")!;
    const gee = sa.songs.filter((s) => s.title_si?.startsWith("සිහින ගී ")).map((s) => s.title_si);
    expect(gee.slice(0, 3)).toEqual(["සිහින ගී 1", "සිහින ගී 2", "සිහින ගී 3"]);
  });

  it("splits a letter into pages of 100", () => {
    const s = groupByLetter(songs, "en").find((g) => g.key === "s")!;
    expect(s.songs.length).toBeGreaterThan(PAGE_SIZE);
    expect(s.pages).toBe(Math.ceil(s.songs.length / PAGE_SIZE));
    expect(pageOf(s.songs, 1)).toHaveLength(PAGE_SIZE);
    expect(pageOf(s.songs, 2)).toHaveLength(s.songs.length - PAGE_SIZE);
  });

  it("files a title starting with a number under 0–9", () => {
    const en = groupByLetter(songs, "en");
    expect(en.find((g) => g.key === "0-9")?.songs.map((s) => s.slug)).toContain("1990-nostalgia");
  });
});

describe("letterPath", () => {
  it("uses clean paths for later pages", () => {
    expect(letterPath("si", "ka")).toBe("/sinhala-a-z/ka/");
    expect(letterPath("en", "k", 1)).toBe("/a-z/k/");
    expect(letterPath("en", "k", 2)).toBe("/a-z/k/2/");
  });
});
