import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { DataError, dataDir, parseDataset } from "../../src/lib/data";
import { buildFixtureData } from "./helpers";

let fixtureDir: string;

beforeAll(() => {
  fixtureDir = buildFixtureData();
});

/** A copy of the fixture output with songs.json changed by `edit`. */
function withSongs(edit: (songs: Record<string, unknown>[]) => void): string {
  const dir = mkdtempSync(path.join(tmpdir(), "sinduhub-bad-"));
  cpSync(fixtureDir, dir, { recursive: true });
  const file = path.join(dir, "songs.json");
  const songs = JSON.parse(readFileSync(file, "utf-8"));
  edit(songs);
  writeFileSync(file, JSON.stringify(songs));
  return dir;
}

describe("parseDataset on the pipeline's fixture output", () => {
  it("loads every song, artist, album and collection", () => {
    const data = parseDataset(fixtureDir);
    expect(data.songs).toHaveLength(154);
    expect(data.artists.length).toBeGreaterThan(5);
    expect(data.albums.length).toBeGreaterThan(0);
    expect(data.collections.map((c) => c.slug).sort()).toEqual([
      "cartoon-songs",
      "stage-drama-songs",
    ]);
  });

  it("never lists a placeholder or a category as an artist", () => {
    const data = parseDataset(fixtureDir);
    const names = data.artists.map((a) => a.name);
    for (const n of ["Unknown", "Stage Drama Songs", "Cartoon Songs"]) {
      expect(names).not.toContain(n);
    }
  });

  it("covers the edge cases the site has to handle", () => {
    const { songs } = parseDataset(fixtureDir);
    expect(songs.some((s) => !s.index)).toBe(true);
    expect(songs.some((s) => s.duplicate_of)).toBe(true);
    expect(songs.some((s) => !s.singers)).toBe(true);
    expect(songs.some((s) => s.image?.width)).toBe(true);
    expect(songs.some((s) => s.image && !s.image.width)).toBe(true);
    expect(songs.some((s) => s.image_raw && !s.image)).toBe(true);
    expect(songs.some((s) => s.youtube)).toBe(true);
    expect(songs.some((s) => s.youtube_link_raw && !s.youtube)).toBe(true);
    expect(songs.some((s) => !s.title_en)).toBe(true);
    expect(songs.some((s) => (s.singers?.length ?? 0) >= 3)).toBe(true);
  });

  it("leaves optional keys out instead of writing empty values", () => {
    const { songs } = parseDataset(fixtureDir);
    for (const song of songs) {
      for (const [key, value] of Object.entries(song)) {
        expect(value, `${song.slug}.${key}`).not.toBe("");
        expect(value, `${song.slug}.${key}`).not.toBeNull();
      }
    }
  });
});

describe("parseDataset errors", () => {
  it("names the missing file and how to make it", () => {
    const empty = mkdtempSync(path.join(tmpdir(), "sinduhub-empty-"));
    expect(() => parseDataset(empty)).toThrow(DataError);
    expect(() => parseDataset(empty)).toThrow(/songs\.json.*data:fixture/s);
  });

  it("stops on a renamed key, naming the record and field", () => {
    const dir = withSongs((songs) => {
      songs[0].slug_renamed = songs[0].slug;
      delete songs[0].slug;
    });
    expect(() => parseDataset(dir)).toThrow(/songs\.json record 0 .*\n\s+- slug:/s);
  });

  it("rejects an empty string where a key should be missing", () => {
    const dir = withSongs((songs) => {
      songs[0].title_en = "";
    });
    expect(() => parseDataset(dir)).toThrow(/title_en/);
  });

  it("rejects a related song that does not exist", () => {
    const dir = withSongs((songs) => {
      songs[0].related_song_ids = ["no-such-song"];
    });
    expect(() => parseDataset(dir)).toThrow(/unknown related song no-such-song/);
  });

  it("rejects repeated slugs", () => {
    const dir = withSongs((songs) => {
      songs[1].slug = songs[0].slug;
    });
    expect(() => parseDataset(dir)).toThrow(/repeated song slugs/);
  });
});

describe("dataDir", () => {
  it("defaults to the repo's data/dist", () => {
    expect(dataDir({}, "/repo/site")).toBe("/repo/data/dist");
  });

  it("uses SITE_DATA_DIR when set", () => {
    expect(dataDir({ SITE_DATA_DIR: ".fixture-data" }, "/repo/site")).toBe(
      "/repo/site/.fixture-data",
    );
  });
});
