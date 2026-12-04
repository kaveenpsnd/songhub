import type { Artist, Album, Song } from "./schema";
import { ROLES, type Role } from "./roles";
import type { Dataset } from "./data";
import { dataLang } from "./lang";
import { artistIndexed, artistIndexedSongCount } from "./indexing";

/** Sinhala name first, English as fallback. */
export function artistName(artist: Pick<Artist, "name" | "name_si" | "slug">): string {
  return artist.name_si ?? artist.name ?? artist.slug;
}

/** "si" when the displayed name is Sinhala, so it is marked up as Sinhala. */
export function artistNameLang(
  artist: Pick<Artist, "name" | "name_si" | "slug">,
): "si" | undefined {
  return dataLang(artistName(artist));
}

/** The English name when it adds something beside the Sinhala one. */
export function artistEnglishName(artist: Pick<Artist, "name" | "name_si">): string | undefined {
  return artist.name_si && artist.name && artist.name !== artist.name_si ? artist.name : undefined;
}

/** The artist's first role in singer → lyricist → composer order. */
export function primaryRole(artist: Artist): Role {
  return ROLES.find((r) => artist.roles.includes(r)) ?? artist.roles[0];
}

/** Songs for one role, in the pipeline's order (indexable and most complete first). */
export function songsForRole(artist: Artist, role: Role, songsById: Map<string, Song>): Song[] {
  const collator = new Intl.Collator("si", { numeric: true });
  const title = (s: Song) => s.title_si ?? s.title_en ?? s.slug;
  return (artist.song_ids[role] ?? [])
    .flatMap((id) => songsById.get(id) ?? [])
    .sort(
      (a, b) =>
        Number(b.index) - Number(a.index) ||
        b.completeness_score - a.completeness_score ||
        collator.compare(title(a), title(b)),
    );
}

/** Artists who have a role, sorted by Sinhala name. */
export function artistsWithRole(artists: Artist[], role: Role): Artist[] {
  const collator = new Intl.Collator("si");
  return artists
    .filter((a) => a.roles.includes(role))
    .sort((a, b) => collator.compare(artistName(a), artistName(b)) || a.slug.localeCompare(b.slug));
}

/** Singers with an indexed hub, most indexed songs first. Never padded. */
export function topSingers(
  data: Pick<Dataset, "artists" | "releases" | "songsById">,
  limit: number,
): Artist[] {
  const count = new Map(data.artists.map((a) => [a.slug, artistIndexedSongCount(a, data)]));
  return data.artists
    .filter((a) => a.roles.includes("singer") && artistIndexed(a, data))
    .sort(
      (a, b) =>
        count.get(b.slug)! - count.get(a.slug)! ||
        new Intl.Collator("si").compare(artistName(a), artistName(b)),
    )
    .slice(0, limit);
}

export interface Collaborator {
  artist: Artist;
  songCount: number;
}

export function collaborators(artist: Artist, data: Pick<Dataset, "artistsById">): Collaborator[] {
  return (artist.top_collaborators ?? []).flatMap((c) => {
    const other = data.artistsById.get(c.id);
    return other ? [{ artist: other, songCount: c.song_count }] : [];
  });
}

export function albumsOf(artist: Artist, albums: Album[]): Album[] {
  const slugs = new Set(artist.album_slugs ?? []);
  return albums.filter((a) => slugs.has(a.slug));
}

/** First letter of an artist's Sinhala name (or English), for grouping role hubs. */
export function artistInitial(artist: Artist): string {
  const name = artistName(artist);
  const sinhala = [...name].find((ch) => ch >= "අ" && ch <= "ෆ");
  if (sinhala) return sinhala;
  const latin = [...name].find((ch) => /[a-z]/i.test(ch));
  return latin ? latin.toUpperCase() : "#";
}

/** Artists grouped by initial, Sinhala letters first in alphabet order, then Latin, then "#". */
export function groupArtists(artists: Artist[]): { initial: string; artists: Artist[] }[] {
  const groups = new Map<string, Artist[]>();
  for (const a of artists) {
    const k = artistInitial(a);
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }
  const rank = (k: string) => (k >= "අ" && k <= "ෆ" ? 0 : k === "#" ? 2 : 1);
  return [...groups.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0))
    .map(([initial, list]) => ({ initial, artists: list }));
}
