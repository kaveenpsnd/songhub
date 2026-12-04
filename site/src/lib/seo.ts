/** Page titles and descriptions for hub pages. Kept to about 60 / 155 characters. */
import type { Artist, Album } from "./schema";
import { artistEnglishName, artistName } from "./artists";
import { ROLE_INFO, type Role } from "./roles";

const graphemes = (s: string) =>
  [...new Intl.Segmenter("si", { granularity: "grapheme" }).segment(s)].length;

/** Uses the first candidate that fits `max` graphemes, else the last one. */
export function fit(candidates: string[], max = 60): string {
  return candidates.find((c) => graphemes(c) <= max) ?? candidates[candidates.length - 1];
}

export function artistTitle(artist: Artist): string {
  const si = artistName(artist);
  const en = artistEnglishName(artist);
  return fit([...(en ? [`${si} (${en}) song lyrics`] : []), `${si} song lyrics`, si], 48);
}

export function artistDescription(artist: Artist): string {
  const si = artistName(artist);
  const en = artistEnglishName(artist);
  const roles = artist.roles.map((r) => ROLE_INFO[r].singular).join(", ");
  const songs = artist.song_count === 1 ? "1 Sinhala song" : `${artist.song_count} Sinhala songs`;
  return `Lyrics of ${songs} by ${si}${en ? ` (${en})` : ""}. ${roles}.`;
}

export function roleTitle(role: Role): string {
  return `Sinhala song ${ROLE_INFO[role].plural.toLowerCase()}`;
}

export function roleDescription(role: Role, count: number): string {
  return `All ${count} Sinhala song ${ROLE_INFO[role].plural.toLowerCase()} on SinduHub, A to Z, with the lyrics of their songs.`;
}

export function albumTitle(album: Album): string {
  return fit([`${album.name} album lyrics`, album.name], 48);
}
