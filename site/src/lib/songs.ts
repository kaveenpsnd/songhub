import { dataLang } from "./lang";
import type { Song } from "./schema";
import type { Dataset } from "./data";
import { songIndexed } from "./indexing";

/** Indexed (released) songs with the highest completeness score, best first. Never padded. */
export function featuredSongs(data: Pick<Dataset, "songs" | "releases">, limit: number): Song[] {
  return data.songs
    .filter((s) => songIndexed(s, data))
    .sort(
      (a, b) =>
        b.completeness_score - a.completeness_score ||
        (a.title_si ?? a.title_en ?? "").localeCompare(b.title_si ?? b.title_en ?? "", "si") ||
        a.id.localeCompare(b.id),
    )
    .slice(0, limit);
}

export interface DisplayName {
  name: string;
  /** "si" for a Sinhala name. */
  lang?: "si";
}

/** Singers' names for display, Sinhala first; optionally without one artist. */
export function singerList(song: Song, excludeId?: string): DisplayName[] {
  return (song.singers ?? [])
    .filter((p) => p.id !== excludeId)
    .flatMap((p) =>
      p.name_si
        ? [{ name: p.name_si, lang: dataLang(p.name_si) }]
        : p.name
          ? [{ name: p.name }]
          : [],
    );
}

/** Singers' Sinhala names, falling back to the English name, joined for display. */
export function singerNames(song: Song): string | undefined {
  const names = (song.singers ?? []).map((p) => p.name_si ?? p.name).filter(Boolean);
  return names.length ? names.join(", ") : undefined;
}
