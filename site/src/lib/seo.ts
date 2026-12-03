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
  return fit([...(en ? [`${si} (${en}) ගීත පද`] : []), `${si} ගීත පද`, si], 48);
}

export function artistDescription(artist: Artist): string {
  const si = artistName(artist);
  const en = artistEnglishName(artist);
  const roles = artist.roles.map((r) => ROLE_INFO[r].credit).join(", ");
  return `${si}${en ? ` (${en})` : ""} ගේ ගීත ${artist.song_count}ක පද. ${roles}. Sinhala song lyrics by ${en ?? si}.`;
}

export function roleTitle(role: Role): string {
  return `${ROLE_INFO[role].plural} | ${ROLE_INFO[role].english}`;
}

export function roleDescription(role: Role, count: number): string {
  return `සිංහල ගීතවල ${ROLE_INFO[role].plural} ${count} දෙනා සහ ඔවුන්ගේ ගීත පද. All Sinhala song ${ROLE_INFO[role].english.toLowerCase()}, A to Z.`;
}

export function albumTitle(album: Album): string {
  return fit([`${album.name} ඇල්බමයේ ගීත පද`, album.name], 48);
}
