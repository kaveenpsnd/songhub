import { describe, expect, it } from "vitest";
import type { Song } from "../../src/lib/schema";
import {
  factLine,
  factText,
  imageSrc,
  mainVersion,
  moreBySinger,
  otherVersions,
  relatedSongs,
  songCredits,
  songCrumbs,
  songDescription,
  songJsonLd,
  songTitle,
  stanzas,
  visibleStanzas,
} from "../../src/lib/song";
import { fixture } from "./fixture";

const data = fixture();
const bySlug = (slug: string): Song => {
  const s = data.songs.find((x) => x.slug === slug);
  if (!s) throw new Error(`no song ${slug}`);
  return s;
};
const graphemes = (s: string) =>
  [...new Intl.Segmenter("si", { granularity: "grapheme" }).segment(s)].length;
const SITE = "https://sinduhub.com";

/** Every value in a JSON tree, so tests can check none is empty. */
function leaves(v: unknown): unknown[] {
  if (Array.isArray(v)) return v.flatMap(leaves);
  if (v && typeof v === "object") return Object.values(v).flatMap(leaves);
  return [v];
}

describe("songTitle", () => {
  const full = bySlug("sanda-eliya");

  it("uses Sinhala, English, singer and site name when it fits", () => {
    expect(songTitle(full)).toBe("සඳ එළිය (Sanda Eliya) – සුනිල් පෙරේරා ටෙස්ට් | SinduHub");
  });

  it("drops the site name, then the singer, then the English title", () => {
    const steps = [
      "සඳ එළිය (Sanda Eliya) – සුනිල් පෙරේරා ටෙස්ට් | SinduHub",
      "සඳ එළිය (Sanda Eliya) – සුනිල් පෙරේරා ටෙස්ට්",
      "සඳ එළිය (Sanda Eliya)",
      "සඳ එළිය",
    ];
    for (let i = 1; i < steps.length; i++) {
      expect(songTitle(full, graphemes(steps[i - 1]) - 1)).toBe(steps[i]);
    }
  });

  it("counts graphemes, not code units, and stays within 60 for every song", () => {
    for (const s of data.songs) {
      const t = songTitle(s);
      const main = s.title_si ?? s.title_en ?? s.slug;
      if (t !== main) expect(graphemes(t)).toBeLessThanOrEqual(60);
    }
  });
});

describe("songDescription", () => {
  it("keeps whole sentences and stays within 155 graphemes", () => {
    for (const s of data.songs) {
      const d = songDescription(s);
      expect(d.endsWith(".")).toBe(true);
      if (d.includes(". ")) expect(graphemes(d)).toBeLessThanOrEqual(155);
      expect(d).not.toMatch(/undefined|null|: \./);
    }
  });

  it("names credits only when they exist", () => {
    const d = songDescription(bySlug("1990-nostalgia"));
    expect(d).toContain("Sung by අමල් බණ්ඩාර ටෙස්ට්.");
    expect(d).not.toContain("Lyrics by");
    expect(d).not.toContain("Music by");
  });
});

describe("songCrumbs", () => {
  it("go through the first singer", () => {
    const names = songCrumbs(bySlug("sanda-eliya")).map((c) => c.name);
    expect(names.slice(1)).toEqual(["Singers", "සුනිල් පෙරේරා ටෙස්ට්", "සඳ එළිය"]);
  });

  it("fall back to the Sinhala letter page with no singer", () => {
    const crumbs = songCrumbs(bySlug("nameless-melody"));
    expect(crumbs[1].path).toBe("/sinhala-a-z/");
    expect(crumbs[2].path).toMatch(/^\/sinhala-a-z\/[a-z]+\/$/);
  });
});

describe("songCredits", () => {
  it("lists every role in order, with links", () => {
    const rows = songCredits(bySlug("sanda-eliya"), data.albums);
    expect(rows.map((r) => r.role)).toEqual(["singer", "lyricist", "composer", "album"]);
    expect(rows[0].people).toHaveLength(2);
    expect(rows[0].people[0].path).toBe("/artists/sunil-perera-test/");
    expect(rows[3].people[0].path).toBe("/albums/sanda-gee-test-album/");
  });

  it("leaves out missing roles instead of showing a placeholder", () => {
    expect(songCredits(bySlug("1990-nostalgia"), data.albums).map((r) => r.role)).toEqual([
      "singer",
    ]);
    expect(songCredits(bySlug("nameless-melody"), data.albums).map((r) => r.role)).toEqual([
      "lyricist",
    ]);
  });

  it("does not link an album without a page", () => {
    const withAlbum = data.songs.find(
      (s) => s.album && !data.albums.find((a) => a.slug === s.album!.slug)?.has_page,
    );
    if (!withAlbum) return;
    const album = songCredits(withAlbum, data.albums).find((r) => r.role === "album");
    expect(album?.people[0].path).toBeUndefined();
  });
});

describe("factLine", () => {
  it("names every singer and the first singer's song count", () => {
    const parts = factLine(bySlug("sanda-eliya"), data)!;
    const line = factText(parts);
    expect(line).toMatch(/^සඳ එළිය is sung by සුනිල් පෙරේරා ටෙස්ට් and නිරෝෂා කුමාරි ටෙස්ට්\./);
    expect(line).toMatch(/SinduHub has \d+ songs? sung by සුනිල් පෙරේරා ටෙස්ට්\.$/);
    expect(parts.find((p) => p.text === "සඳ එළිය")?.lang).toBe("si");
    expect(parts.find((p) => p.text.includes("is sung by"))?.lang).toBeUndefined();
  });

  it("is missing for a song with no singer", () => {
    expect(factLine(bySlug("nameless-melody"), data)).toBeUndefined();
  });
});

describe("related lists", () => {
  for (const song of data.songs.filter((s) => s.index)) {
    it(`${song.slug}: no overlap, no noindex songs, no own versions`, () => {
      const more = moreBySinger(song, data);
      const related = relatedSongs(song, data, more);
      expect(more.length).toBeLessThanOrEqual(6);
      expect(related.length).toBeLessThanOrEqual(8);
      const ids = [...more, ...related].map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      const own = new Set([song.id, song.duplicate_of, ...(song.duplicates ?? [])]);
      for (const s of [...more, ...related]) {
        expect(s.index).toBe(true);
        expect(own.has(s.id)).toBe(false);
      }
    });
  }

  it("leave out the live version of sanda-eliya", () => {
    const ids = moreBySinger(bySlug("sanda-eliya"), data).map((s) => s.slug);
    expect(ids).not.toContain("sanda-eliya-live");
  });
});

describe("versions", () => {
  it("link a near-duplicate to its main version and back", () => {
    expect(mainVersion(bySlug("sanda-eliya-live"), data)?.slug).toBe("sanda-eliya");
    expect(otherVersions(bySlug("sanda-eliya"), data).map((s) => s.slug)).toEqual([
      "sanda-eliya-live",
    ]);
    expect(mainVersion(bySlug("sanda-eliya"), data)).toBeUndefined();
  });
});

describe("stanzas", () => {
  it("split on blank lines and trim", () => {
    expect(stanzas("a\n b \n\n\n c\n   \nd\n")).toEqual([["a", "b"], ["c"], ["d"]]);
    expect(stanzas("   \n\n")).toEqual([]);
  });

  it("show only the first stanza in excerpt mode", () => {
    expect(visibleStanzas("a\n\nb", "excerpt")).toEqual([["a"]]);
    expect(visibleStanzas("a\n\nb", "full")).toEqual([["a"], ["b"]]);
  });
});

describe("imageSrc", () => {
  it("is root-relative on the site's own domain only", () => {
    expect(imageSrc("https://sinduhub.com/img/songs/x.webp", SITE)).toBe("/img/songs/x.webp");
    expect(imageSrc("https://cdn.example.com/x.webp", SITE)).toBe("https://cdn.example.com/x.webp");
  });
});

describe("songJsonLd", () => {
  it("describes a full song", () => {
    const ld = songJsonLd(bySlug("sanda-eliya"), {
      site: SITE,
      fullLyrics: true,
      albums: data.albums,
    });
    expect(ld["@type"]).toBe("MusicRecording");
    expect(ld.url).toBe("https://sinduhub.com/songs/sanda-eliya/");
    expect(ld.byArtist).toHaveLength(2);
    expect(ld.inAlbum?.url).toBe("https://sinduhub.com/albums/sanda-gee-test-album/");
    expect(ld.recordingOf.lyricist?.name).toBe("ප්‍රේමසිරි ලේඛක ටෙස්ට්");
    expect(ld.recordingOf.lyrics?.text).toBe(bySlug("sanda-eliya").lyrics);
    expect(ld.image?.width).toBe(1080);
  });

  it("leaves lyrics out unless the page shows them in full", () => {
    const ld = songJsonLd(bySlug("sanda-eliya"), { site: SITE, fullLyrics: false, albums: [] });
    expect(ld.recordingOf.lyrics).toBeUndefined();
  });

  it("never holds an empty value", () => {
    for (const s of data.songs) {
      const ld = songJsonLd(s, { site: SITE, fullLyrics: true, albums: data.albums });
      for (const v of leaves(ld)) {
        expect(v).not.toBeUndefined();
        expect(v).not.toBeNull();
        expect(v).not.toBe("");
      }
    }
  });

  it("leaves out missing parts", () => {
    const ld = songJsonLd(bySlug("1990-nostalgia"), { site: SITE, fullLyrics: true, albums: [] });
    expect(ld).not.toHaveProperty("inAlbum");
    expect(ld).not.toHaveProperty("image");
    expect(ld.recordingOf).not.toHaveProperty("composer");
  });
});

describe("collections", () => {
  it("show as a linked credit row with an English label", () => {
    const rows = songCredits(bySlug("maname-raja-gee"), data.albums);
    expect(rows.map((r) => r.role)).toEqual(["collection"]);
    expect(rows[0]).toMatchObject({ label: "Collection" });
    expect(rows[0].people[0]).toMatchObject({
      name: "වේදිකා නාට්‍ය ගීත",
      path: "/collections/stage-drama-songs/",
    });
  });

  it("sit next to real singers without replacing them", () => {
    const rows = songCredits(bySlug("punchi-ape-gama"), data.albums);
    expect(rows.map((r) => r.role)).toEqual(["singer", "collection"]);
  });

  it("give the breadcrumb when there is no singer", () => {
    const crumbs = songCrumbs(bySlug("maname-raja-gee"));
    expect(crumbs.map((c) => c.path)).toEqual([
      "/",
      "/collections/",
      "/collections/stage-drama-songs/",
      undefined,
    ]);
  });

  it("go into the JSON-LD as genre, and the song has no fact line", () => {
    const song = bySlug("maname-raja-gee");
    const ld = songJsonLd(song, { site: SITE, fullLyrics: true, albums: data.albums });
    expect(ld.genre).toEqual(["Stage Drama Songs"]);
    expect(ld).not.toHaveProperty("byArtist");
    expect(factLine(song, data)).toBeUndefined();
  });

  it("an Unknown singer is left out entirely", () => {
    const song = bySlug("nonamaka-gee");
    expect(songCredits(song, data.albums)).toEqual([]);
    expect(songDescription(song)).not.toMatch(/Unknown/);
  });
});
