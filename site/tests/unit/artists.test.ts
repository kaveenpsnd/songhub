import { describe, expect, it } from "vitest";
import {
  artistEnglishName,
  artistInitial,
  artistName,
  artistsWithRole,
  collaborators,
  groupArtists,
  primaryRole,
  songsForRole,
  topSingers,
} from "../../src/lib/artists";
import { artistDescription, artistTitle, fit } from "../../src/lib/seo";
import { fixture } from "./fixture";

const data = fixture();
const bySlug = (slug: string) => data.artists.find((a) => a.slug === slug)!;

describe("artist helpers", () => {
  it("names artists in Sinhala first, English beside it", () => {
    const a = bySlug("sunil-perera-test");
    expect(artistName(a)).toBe("සුනිල් පෙරේරා ටෙස්ට්");
    expect(artistEnglishName(a)).toBe("Sunil Perera Test");
  });

  it("uses singer as the primary role for someone who also writes", () => {
    const a = bySlug("sunil-perera-test");
    expect(a.roles).toEqual(["singer", "lyricist"]);
    expect(primaryRole(a)).toBe("singer");
  });

  it("lists each role's songs, all of them, in the pipeline's order", () => {
    const a = bySlug("sihina-prolific-test");
    const songs = songsForRole(a, "singer", data.songsById);
    expect(songs).toHaveLength(105);
    const titles = songs.map((s) => s.title_si);
    expect(titles.slice(0, 3)).toEqual(["සිහින ගී 1", "සිහින ගී 2", "සිහින ගී 3"]);
    expect(songsForRole(a, "lyricist", data.songsById)).toEqual([]);
  });

  it("filters and sorts artists by role", () => {
    const lyricists = artistsWithRole(data.artists, "lyricist");
    expect(lyricists.every((a) => a.roles.includes("lyricist"))).toBe(true);
    expect(lyricists.map((a) => a.slug)).toContain("sunil-perera-test");
  });

  it("top singers only include indexable hubs, most songs first, never padded", () => {
    const top = topSingers(data.artists, 50);
    expect(top.every((a) => a.hub_indexable)).toBe(true);
    expect(top.map((a) => a.slug)).not.toContain("saman-one-song-test");
    expect(top[0].slug).toBe("sihina-prolific-test");
  });

  it("resolves collaborators to artists", () => {
    const people = collaborators(bySlug("sunil-perera-test"), data);
    expect(people.length).toBeGreaterThan(0);
    expect(people.every((p) => p.artist.slug && p.songCount > 0)).toBe(true);
  });

  it("groups artists by Sinhala initial", () => {
    const groups = groupArtists(data.artists);
    expect(groups.flatMap((g) => g.artists)).toHaveLength(data.artists.length);
    expect(artistInitial(bySlug("sunil-perera-test"))).toBe("ස");
  });
});

describe("titles", () => {
  it("drops the English name when the title gets long", () => {
    const long = bySlug("rukmani-seneviratne-wickramasinghe-test");
    expect(artistTitle(long)).not.toContain("Rukmani");
    expect(artistTitle(bySlug("amal-bandara-test"))).toBe(
      "අමල් බණ්ඩාර ටෙස්ට් (Amal Bandara Test) song lyrics",
    );
  });

  it("counts Sinhala by grapheme, not code unit", () => {
    expect(fit(["කෙ".repeat(30)], 30)).toBe("කෙ".repeat(30));
  });

  it("descriptions use real counts and no placeholders", () => {
    const artist = bySlug("sunil-perera-test");
    const d = artistDescription(artist);
    expect(d).toContain(`Lyrics of ${artist.song_count} Sinhala songs`);
    expect(d).not.toMatch(/undefined|null|Unknown/);
  });
});
