/**
 * Everything the song page shows that is worked out from the data: title,
 * description, breadcrumb, credits, fact line, related lists and JSON-LD.
 * Each optional part is left out when its data is missing, never filled in.
 */
import type { Dataset } from "./data";
import { songIndexed } from "./indexing";
import type { Album, Person, Song } from "./schema";
import { artistName } from "./artists";
import { HOME_CRUMB, type Crumb } from "./breadcrumbs";
import { letterOf, letterPath, SCRIPT_BASE, SCRIPT_NAME } from "./letters";
import { ROLE_INFO } from "./roles";
import { SITE_NAME, absoluteUrl } from "./site";
import { fit } from "./seo";
import { collectionName } from "./collections";
import { dataLang } from "./lang";
import { albumPath, artistPath, collectionPath, COLLECTIONS_PATH, songPath } from "./urls";

const graphemes = (s: string) =>
  [...new Intl.Segmenter("si", { granularity: "grapheme" }).segment(s)].length;

/** Sinhala name first, English as fallback; "si" marks a Sinhala name. */
export function personName(p: Person): { name: string; lang?: "si" } {
  const name = p.name_si ?? p.name ?? p.id;
  return { name, lang: dataLang(name) };
}

/** The song's main title (Sinhala) and the English title when both exist. */
export function songTitles(song: Song): { main: string; mainLang?: "si"; english?: string } {
  if (song.title_si) {
    // Some rows repeat the Sinhala title in the English column; show it once.
    const english = song.title_en !== song.title_si ? song.title_en : undefined;
    return { main: song.title_si, mainLang: dataLang(song.title_si), english };
  }
  return { main: song.title_en ?? song.slug };
}

const firstSinger = (song: Song) => song.singers?.[0];

/**
 * <title>: "{si} ({en}) – {singer} | SinduHub". Over 60 characters it drops
 * " | SinduHub", then " – {singer}", then the English title. Words are never cut.
 */
export function songTitle(song: Song, max = 60): string {
  const { main, english } = songTitles(song);
  const base = english ? `${main} (${english})` : main;
  const singer = firstSinger(song);
  const withSinger = singer ? `${base} – ${personName(singer).name}` : base;
  return fit([`${withSinger} | ${SITE_NAME}`, withSinger, base, main], max);
}

/** Meta description: title, singers, lyricist, composer, then the English names, to about 155 characters. */
export function songDescription(song: Song, max = 155): string {
  const { main, english } = songTitles(song);
  const names = (people: Person[] | undefined) =>
    (people ?? []).map((p) => personName(p).name).join(", ");
  const parts = [`${main}${english ? ` (${english})` : ""} Sinhala song lyrics.`];
  if (song.singers) parts.push(`Sung by ${names(song.singers)}.`);
  if (song.lyricist) parts.push(`Lyrics by ${names([song.lyricist])}.`);
  if (song.composer) parts.push(`Music by ${names([song.composer])}.`);
  const singerEn = song.singers?.[0]?.name;
  if (english && singerEn && singerEn !== song.singers?.[0]?.name_si) {
    parts.push(`${english} by ${singerEn}.`);
  }
  // Keep whole sentences: drop from the end until it fits, always keeping the first.
  while (parts.length > 1 && graphemes(parts.join(" ")) > max) parts.pop();
  return parts.join(" ");
}

/**
 * Home › Singers › {first singer} › {song}. With no singer: Home › Collections ›
 * {collection} › {song} when the song is in one, else Home › Sinhala A–Z › {letter} › {song}.
 */
export function songCrumbs(song: Song): Crumb[] {
  const { main, mainLang } = songTitles(song);
  const singer = firstSinger(song);
  if (singer?.slug) {
    const n = personName(singer);
    return [
      HOME_CRUMB,
      { name: ROLE_INFO.singer.plural, path: ROLE_INFO.singer.path },
      { name: n.name, path: artistPath(singer.slug), lang: n.lang },
      { name: main, lang: mainLang },
    ];
  }
  const collection = song.collections?.[0];
  if (collection) {
    const c = collectionName(collection);
    return [
      HOME_CRUMB,
      { name: "Collections", path: COLLECTIONS_PATH },
      { name: c.name, path: collectionPath(collection.slug), lang: c.lang },
      { name: main, lang: mainLang },
    ];
  }
  const letter = letterOf(song, "si");
  return [
    HOME_CRUMB,
    { name: SCRIPT_NAME.si, path: SCRIPT_BASE.si },
    { name: letter.label, path: letterPath("si", letter.key), lang: dataLang(letter.label) },
    { name: main, lang: mainLang },
  ];
}

export interface CreditLink {
  name: string;
  lang?: "si";
  /** Missing when the target page does not exist (album without a page). */
  path?: string;
}

export interface CreditRow {
  role: "singer" | "lyricist" | "composer" | "collection" | "album";
  label: string;
  people: CreditLink[];
}

/** Credit rows in order; a row exists only when its field does. */
export function songCredits(song: Song, albums: Album[]): CreditRow[] {
  const link = (p: Person): CreditLink => ({
    ...personName(p),
    path: p.slug ? artistPath(p.slug) : undefined,
  });
  const rows: CreditRow[] = [];
  if (song.singers)
    rows.push({ role: "singer", label: ROLE_INFO.singer.credit, people: song.singers.map(link) });
  if (song.lyricist)
    rows.push({
      role: "lyricist",
      label: ROLE_INFO.lyricist.credit,
      people: [link(song.lyricist)],
    });
  if (song.composer)
    rows.push({
      role: "composer",
      label: ROLE_INFO.composer.credit,
      people: [link(song.composer)],
    });
  if (song.collections) {
    rows.push({
      role: "collection",
      label: "Collection",
      people: song.collections.map((c) => ({ ...collectionName(c), path: collectionPath(c.slug) })),
    });
  }
  if (song.album) {
    const album = albums.find((a) => a.slug === song.album!.slug);
    rows.push({
      role: "album",
      label: "Album",
      people: [
        {
          name: song.album.name,
          lang: dataLang(song.album.name),
          path: album?.has_page ? albumPath(album.slug) : undefined,
        },
      ],
    });
  }
  return rows;
}

export interface TextPart {
  text: string;
  lang?: "si";
}

/**
 * The answer-first fact line under the credits, as text parts so Sinhala names
 * are marked up, e.g. "සඳ එළිය is sung by සුනිල් පෙරේරා and නිරෝෂා කුමාරි.
 * SinduHub has 10 songs sung by සුනිල් පෙරේරා." Returns nothing with no singer.
 */
export function factLine(song: Song, data: Pick<Dataset, "artistsById">): TextPart[] | undefined {
  const singer = firstSinger(song);
  if (!singer) return undefined;
  const { main, mainLang } = songTitles(song);
  const names = (song.singers ?? []).map(personName);
  const parts: TextPart[] = [{ text: main, lang: mainLang }, { text: " is sung by " }];
  names.forEach((n, i) => {
    if (i > 0) parts.push({ text: i === names.length - 1 ? " and " : ", " });
    parts.push({ text: n.name, lang: n.lang });
  });
  parts.push({ text: "." });
  const artist = data.artistsById.get(singer.id);
  const count = artist?.song_ids.singer?.length ?? 0;
  if (artist && count > 1) {
    const name = artistName(artist);
    parts.push(
      { text: ` ${SITE_NAME} has ${count} songs sung by ` },
      { text: name, lang: dataLang(name) },
      { text: "." },
    );
  }
  return parts;
}

/** The fact line as plain text (for tests and descriptions). */
export const factText = (parts: TextPart[] | undefined) => parts?.map((p) => p.text).join("");

/** The ids of a song and all its near-duplicate versions. */
function cluster(song: Song): Set<string> {
  return new Set(
    [song.id, song.duplicate_of, ...(song.duplicates ?? [])].filter((x): x is string => !!x),
  );
}

/** Up to 6 other indexed (released) songs by the first singer, best first. */
export function moreBySinger(
  song: Song,
  data: Pick<Dataset, "artistsById" | "songsById" | "releases">,
  limit = 6,
): Song[] {
  const singer = firstSinger(song);
  if (!singer) return [];
  const skip = cluster(song);
  return (data.artistsById.get(singer.id)?.song_ids.singer ?? [])
    .flatMap((id) => data.songsById.get(id) ?? [])
    .filter((s) => songIndexed(s, data) && !skip.has(s.id))
    .slice(0, limit);
}

/** Related songs: indexed (released), existing, not this song or its versions, not already in `exclude`. At most 8. */
export function relatedSongs(
  song: Song,
  data: Pick<Dataset, "songsById" | "releases">,
  exclude: Song[] = [],
  limit = 8,
): Song[] {
  const skip = new Set([...cluster(song), ...exclude.map((s) => s.id)]);
  return (song.related_song_ids ?? [])
    .flatMap((id) => data.songsById.get(id) ?? [])
    .filter((s) => songIndexed(s, data) && !skip.has(s.id))
    .slice(0, limit);
}

/** Lyrics as stanzas of lines. Blank lines separate stanzas. */
export function stanzas(lyrics: string): string[][] {
  return lyrics
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    )
    .filter((block) => block.length > 0);
}

/** Lyrics shown under the site-wide mode: everything, or the first stanza. */
export function visibleStanzas(lyrics: string, mode: "full" | "excerpt"): string[][] {
  const all = stanzas(lyrics);
  return mode === "full" ? all : all.slice(0, 1);
}

/** Image src for the page: root-relative when the image is on the site's own domain. */
export function imageSrc(url: string, site: URL | string): string {
  const u = new URL(url);
  return u.origin === new URL(site).origin ? u.pathname : u.href;
}

interface JsonLdOptions {
  site: URL | string;
  /** Full lyrics are only put in the JSON-LD when the page shows them in full. */
  fullLyrics: boolean;
  albums: Album[];
}

/** schema.org MusicRecording. Optional properties are missing when the data is, never empty. */
export function songJsonLd(song: Song, { site, fullLyrics, albums }: JsonLdOptions) {
  const person = (p: Person) => ({
    "@type": "Person",
    name: personName(p).name,
    ...(p.name && p.name_si && p.name !== p.name_si ? { alternateName: p.name } : {}),
    ...(p.slug ? { url: absoluteUrl(artistPath(p.slug), site) } : {}),
  });
  const { main, english } = songTitles(song);
  const album = song.album ? albums.find((a) => a.slug === song.album!.slug) : undefined;
  const composition = {
    "@type": "MusicComposition",
    name: main,
    ...(song.lyricist ? { lyricist: person(song.lyricist) } : {}),
    ...(song.composer ? { composer: person(song.composer) } : {}),
    ...(fullLyrics && song.lyrics.trim()
      ? { lyrics: { "@type": "CreativeWork", text: song.lyrics, inLanguage: "si" } }
      : {}),
  };
  return {
    "@context": "https://schema.org",
    "@type": "MusicRecording",
    name: main,
    ...(english ? { alternateName: english } : {}),
    url: absoluteUrl(songPath(song.slug), site),
    inLanguage: "si",
    ...(song.singers ? { byArtist: song.singers.map(person) } : {}),
    ...(song.album
      ? {
          inAlbum: {
            "@type": "MusicAlbum",
            name: song.album.name,
            ...(album?.has_page ? { url: absoluteUrl(albumPath(album.slug), site) } : {}),
          },
        }
      : {}),
    recordingOf: composition,
    ...(song.collections
      ? { genre: song.collections.map((c) => c.name ?? collectionName(c).name) }
      : {}),
    ...(song.image
      ? {
          image: {
            "@type": "ImageObject",
            contentUrl: song.image.url,
            ...(song.image.width ? { width: song.image.width } : {}),
            ...(song.image.height ? { height: song.image.height } : {}),
          },
        }
      : {}),
  };
}

/** The main version of a near-duplicate song. */
export function mainVersion(song: Song, data: Pick<Dataset, "songsById">): Song | undefined {
  return song.duplicate_of ? data.songsById.get(song.duplicate_of) : undefined;
}

/** Other versions of a main song (near-duplicates that point at it). */
export function otherVersions(song: Song, data: Pick<Dataset, "songsById">): Song[] {
  return (song.duplicates ?? []).flatMap((id) => data.songsById.get(id) ?? []);
}
