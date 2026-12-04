import { beforeAll, describe, expect, it } from "vitest";
import { parseDataset } from "../../src/lib/data";
import type { Song } from "../../src/lib/schema";
import { featuredSongs, singerList, singerNames } from "../../src/lib/songs";
import { allReleased } from "../../src/lib/waves";
import { buildFixtureData } from "./helpers";

let songs: Song[];
const withAll = (list: Song[]) => ({ songs: list, releases: allReleased(list) });

beforeAll(() => {
  songs = parseDataset(buildFixtureData()).songs;
});

describe("featuredSongs", () => {
  it("only picks indexable songs, best first", () => {
    const featured = featuredSongs(withAll(songs), 6);
    expect(featured).toHaveLength(6);
    expect(featured.every((s) => s.index)).toBe(true);
    const scores = featured.map((s) => s.completeness_score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("is never padded", () => {
    expect(featuredSongs(withAll(songs.slice(0, 2)), 6).length).toBeLessThanOrEqual(2);
    expect(featuredSongs(withAll([]), 6)).toEqual([]);
  });
});

describe("singerNames", () => {
  it("uses Sinhala names", () => {
    const song = songs.find((s) => (s.singers?.length ?? 0) > 1)!;
    expect(singerNames(song)).toBe(song.singers!.map((p) => p.name_si).join(", "));
  });

  it("is missing for a song with no singer", () => {
    expect(singerNames(songs.find((s) => !s.singers)!)).toBeUndefined();
  });
});

describe("singerList", () => {
  it("marks English-only names and can leave one singer out", () => {
    const duet = songs.find((s) => s.singers?.some((p) => p.id === "110") && s.singers.length > 1)!;
    expect(singerList(duet)).toContainEqual({ name: "Jo" });
    expect(singerList(duet, "110").map((n) => n.name)).not.toContain("Jo");
  });
});
