import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { parseDataset, type Dataset } from "../../src/lib/data";
import {
  albumIndexed,
  artistIndexed,
  collectionIndexed,
  releaseDate,
  songIndexed,
} from "../../src/lib/indexing";
import {
  artistEntries,
  hubEntries,
  releasedWaves,
  sitemapFiles,
  songEntries,
} from "../../src/lib/sitemap";
import { buildDate, resolveWaves, wavesFile, WavesError } from "../../src/lib/waves";
import { buildFixtureData, SITE_ROOT } from "./helpers";

const FIXTURE_WAVES = path.join(SITE_ROOT, "tests/fixtures/waves.json");
let dir: string;
let data: Dataset;

beforeAll(() => {
  dir = buildFixtureData();
  data = parseDataset(dir, { file: FIXTURE_WAVES, today: "2026-12-04" });
});

const song = (slug: string) => data.songs.find((s) => s.slug === slug)!;
const artist = (slug: string) => data.artists.find((a) => a.slug === slug)!;
const resolve = (waves: unknown, today = "2026-12-04") =>
  resolveWaves({ waves }, data.songs, data.artists, today);

describe("resolveWaves", () => {
  it("pins named songs and singers, then fills each wave with the most complete songs", () => {
    const [w1, w2, w3] = data.releases.waves;
    expect(w1.songIds).toHaveLength(70);
    const sunil = artist("sunil-perera-test").song_ids.singer!;
    expect(sunil.every((id) => w1.songIds.includes(id) || !data.songsById.get(id)!.index)).toBe(
      true,
    );
    expect(w3.songIds).toEqual([song("ra-wessa").id]);
    const all = [...w1.songIds, ...w2.songIds, ...w3.songIds];
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(data.songs.filter((s) => s.index).length);
  });

  it("never puts a noindex song in a wave", () => {
    const releases = resolve([
      { name: "a", release: "2026-01-01", songs: { slugs: ["short-song"], top: 5 } },
    ]);
    expect(releases.waveOf(song("short-song").id)).toBeUndefined();
    expect(releases.waves[0].songIds).toHaveLength(5);
  });

  it("releases a wave on its date, and never one without a date", () => {
    const waves = [
      { name: "a", release: "2026-12-04", songs: { top: 1 } },
      { name: "b", release: "2026-12-05", songs: { top: 1 } },
      { name: "c", songs: { top: 1 } },
    ];
    expect(resolve(waves).waves.map((w) => w.released)).toEqual([true, false, false]);
  });

  it("stops on names that match nothing, repeats and bad dates", () => {
    expect(() => resolve([{ name: "a", songs: { slugs: ["no-such-song"] } }])).toThrow(
      /wave "a" names unknown song "no-such-song"/,
    );
    expect(() => resolve([{ name: "a", songs: { singers: ["nobody"] } }])).toThrow(
      /unknown singer "nobody"/,
    );
    expect(() =>
      resolve([
        { name: "a", songs: { top: 1 } },
        { name: "a", songs: { top: 1 } },
      ]),
    ).toThrow(/names wave "a" twice/);
    expect(() =>
      resolve([
        { name: "a", songs: { slugs: ["sanda-eliya"] } },
        { name: "b", songs: { slugs: ["sanda-eliya"] } },
      ]),
    ).toThrow(/named in both "a" and "b"/);
    expect(() => resolve([{ name: "a", release: "15/12/2026", songs: { top: 1 } }])).toThrow(
      WavesError,
    );
    expect(() => resolve([{ name: "a", songs: {} }])).toThrow(/picks no songs/);
  });

  it("stops the build when the waves file is missing", () => {
    const empty = mkdtempSync(path.join(tmpdir(), "sinduhub-waves-"));
    expect(() =>
      parseDataset(dir, { file: path.join(empty, "waves.json"), today: "2026-12-04" }),
    ).toThrow(/Missing .*waves\.json/);
    const bad = path.join(empty, "bad.json");
    writeFileSync(bad, "{");
    expect(() => parseDataset(dir, { file: bad, today: "2026-12-04" })).toThrow(/not valid JSON/);
  });

  it("reads its file and date from the environment", () => {
    expect(wavesFile({}, "/repo/site")).toBe("/repo/data/waves.json");
    expect(wavesFile({ SITE_WAVES_FILE: "w.json" }, "/repo/site")).toBe("/repo/site/w.json");
    expect(buildDate({}, new Date("2026-12-04T23:00:00Z"))).toBe("2026-12-04");
    expect(buildDate({ SITE_RELEASE_DATE: "2027-01-01" })).toBe("2027-01-01");
    expect(() => buildDate({ SITE_RELEASE_DATE: "soon" })).toThrow(WavesError);
  });
});

describe("indexing follows the waves", () => {
  it("holds back a song in an unreleased wave, and hubs that depend on it", () => {
    expect(songIndexed(song("ra-wessa"), data)).toBe(false);
    expect(songIndexed(song("sanda-eliya"), data)).toBe(true);
    // Chandraleka's other song is released, but one song is not enough for a hub.
    expect(artist("chandraleka-perera-test").hub_indexable).toBe(true);
    expect(artistIndexed(artist("chandraleka-perera-test"), data)).toBe(false);
    expect(artistIndexed(artist("sunil-perera-test"), data)).toBe(true);
  });

  it("releases nothing before the first wave date", () => {
    const early = parseDataset(dir, { file: FIXTURE_WAVES, today: "2025-12-31" });
    expect(early.songs.some((s) => songIndexed(s, early))).toBe(false);
    expect(early.artists.some((a) => artistIndexed(a, early))).toBe(false);
    expect(early.albums.some((a) => albumIndexed(a, early))).toBe(false);
    expect(early.collections.some((c) => collectionIndexed(c, early))).toBe(false);
    expect(sitemapFiles(early)).toEqual(["/sitemap-hubs.xml", "/sitemap-artists.xml"]);
    expect(artistEntries(early)).toEqual([]);
    expect(hubEntries(early).some((e) => e.path.startsWith("/albums/"))).toBe(false);
  });

  it("dates a page by the newest wave that released one of its songs", () => {
    const s = song("sanda-eliya");
    expect(releaseDate([s], data)).toBe("2026-01-01");
    expect(releaseDate(data.songs, data)).toBe("2026-06-01");
    expect(releaseDate([song("ra-wessa")], data)).toBeUndefined();
  });
});

describe("wave sitemaps", () => {
  it("make one song sitemap per released wave, dated by the wave", () => {
    expect(releasedWaves(data).map((w) => w.name)).toEqual(["wave-1", "wave-2"]);
    expect(sitemapFiles(data)).toEqual([
      "/sitemap-hubs.xml",
      "/sitemap-artists.xml",
      "/sitemap-songs-wave-1.xml",
      "/sitemap-songs-wave-2.xml",
    ]);
    const [w1, w2, w3] = data.releases.waves;
    const first = songEntries(data, w1);
    expect(first.map((e) => e.path)).toContain("/songs/sanda-eliya/");
    expect(first.every((e) => e.lastmod === "2026-01-01")).toBe(true);
    expect(songEntries(data, w2).every((e) => e.lastmod === "2026-06-01")).toBe(true);
    expect(songEntries(data, w3)).toEqual([]);
  });

  it("leave held-back songs and hubs out", () => {
    const songPaths = data.releases.waves.flatMap((w) => songEntries(data, w)).map((e) => e.path);
    expect(songPaths).not.toContain("/songs/ra-wessa/");
    expect(artistEntries(data).map((e) => e.path)).not.toContain(
      "/artists/chandraleka-perera-test/",
    );
  });

  it("never invent a date", () => {
    const entries = [...hubEntries(data), ...artistEntries(data)];
    const dates = new Set(entries.flatMap((e) => (e.lastmod ? [e.lastmod] : [])));
    expect([...dates].sort()).toEqual(["2026-01-01", "2026-06-01"]);
  });
});
