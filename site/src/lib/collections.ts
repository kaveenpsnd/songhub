/** Song collections: category names from the credits (Stage Drama Songs, Children Songs ...). */
import type { Collection } from "./schema";
import { dataLang } from "./lang";

/** Sinhala name first, English as fallback; "en" marks an English-only name. */
export function collectionName(c: Pick<Collection, "name" | "name_si" | "slug">): {
  name: string;
  lang?: "si";
} {
  const name = c.name_si ?? c.name ?? c.slug;
  return { name, lang: dataLang(name) };
}

/** The English name, shown under the Sinhala one when both exist. */
export function collectionEnglishName(c: Pick<Collection, "name" | "name_si">): string | undefined {
  return c.name_si && c.name && c.name !== c.name_si ? c.name : undefined;
}

/** A collection page is indexed when it has at least one indexable song. */
export const collectionIndexable = (c: Collection) => c.indexable_song_count > 0;

/** Collections sorted by size, largest first, then by English name. */
export function sortedCollections(collections: Collection[]): Collection[] {
  return [...collections].sort(
    (a, b) => b.song_count - a.song_count || (a.name ?? a.slug).localeCompare(b.name ?? b.slug),
  );
}
