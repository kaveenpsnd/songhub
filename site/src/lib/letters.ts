/**
 * A–Z grouping in both scripts. English letters come from the song slug
 * (first_letter_en), Sinhala letters from the Sinhala title (first_letter_si).
 * Sinhala addresses use romanised keys (/sinhala-a-z/ka/) because Sinhala letters
 * in a URL turn into %E0%B6%9A when shared; the letter itself is the heading.
 */
import type { Song } from "./schema";

export type Script = "en" | "si";

export interface LetterInfo {
  key: string;
  label: string;
}

/** Sinhala letters in alphabet order (Unicode order is the traditional order). */
export const SINHALA_LETTERS: LetterInfo[] = [
  ["අ", "a"],
  ["ආ", "aa"],
  ["ඇ", "ae"],
  ["ඈ", "aae"],
  ["ඉ", "i"],
  ["ඊ", "ii"],
  ["උ", "u"],
  ["ඌ", "uu"],
  ["ඍ", "ru"],
  ["ඎ", "ruu"],
  ["ඏ", "ilu"],
  ["ඐ", "iluu"],
  ["එ", "e"],
  ["ඒ", "ee"],
  ["ඓ", "ai"],
  ["ඔ", "o"],
  ["ඕ", "oo"],
  ["ඖ", "au"],
  ["ක", "ka"],
  ["ඛ", "kha"],
  ["ග", "ga"],
  ["ඝ", "gha"],
  ["ඞ", "ng"],
  ["ඟ", "nga"],
  ["ච", "cha"],
  ["ඡ", "chha"],
  ["ජ", "ja"],
  ["ඣ", "jha"],
  ["ඤ", "nya"],
  ["ඥ", "gna"],
  ["ඦ", "nja"],
  ["ට", "ta"],
  ["ඨ", "tta"],
  ["ඩ", "da"],
  ["ඪ", "dda"],
  ["ණ", "nna"],
  ["ඬ", "nnda"],
  ["ත", "tha"],
  ["ථ", "thha"],
  ["ද", "dha"],
  ["ධ", "dhha"],
  ["න", "na"],
  ["ඳ", "nda"],
  ["ප", "pa"],
  ["ඵ", "pha"],
  ["බ", "ba"],
  ["භ", "bha"],
  ["ම", "ma"],
  ["ඹ", "mba"],
  ["ය", "ya"],
  ["ර", "ra"],
  ["ල", "la"],
  ["ව", "va"],
  ["ශ", "sha"],
  ["ෂ", "ssha"],
  ["ස", "sa"],
  ["හ", "ha"],
  ["ළ", "lla"],
  ["ෆ", "fa"],
].map(([label, key]) => ({ label, key }));

const ENGLISH_LETTERS: LetterInfo[] = [
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((l) => ({ label: l, key: l.toLowerCase() })),
];

/** Songs whose title has no letter of the script ("#" from the pipeline). */
const OTHER: Record<Script, LetterInfo> = {
  en: { label: "0–9", key: "0-9" },
  si: { label: "Other", key: "other" },
};

export const LETTERS: Record<Script, LetterInfo[]> = {
  en: [...ENGLISH_LETTERS, OTHER.en],
  si: [...SINHALA_LETTERS, OTHER.si],
};

export const PAGE_SIZE = 100;

export const SCRIPT_BASE: Record<Script, string> = { en: "/a-z/", si: "/sinhala-a-z/" };
export const SCRIPT_NAME: Record<Script, string> = { en: "English A–Z", si: "Sinhala A–Z" };

/** The letter a song is filed under in a script. */
export function letterOf(song: Song, script: Script): LetterInfo {
  const raw = script === "en" ? song.first_letter_en : song.first_letter_si;
  return LETTERS[script].find((l) => l.label === raw) ?? OTHER[script];
}

const collators: Record<Script, Intl.Collator> = {
  en: new Intl.Collator("en", { sensitivity: "base", numeric: true }),
  si: new Intl.Collator("si", { sensitivity: "base", numeric: true }),
};

/** The title a song is sorted and shown by in a script, falling back to the other. */
export function titleIn(song: Song, script: Script): string {
  return (
    (script === "en" ? (song.title_en ?? song.title_si) : (song.title_si ?? song.title_en)) ??
    song.slug
  );
}

export interface LetterGroup extends LetterInfo {
  songs: Song[];
  pages: number;
}

/** Songs grouped by letter, in alphabet order, sorted by title. Empty letters are left out. */
export function groupByLetter(songs: Song[], script: Script): LetterGroup[] {
  const buckets = new Map<string, Song[]>();
  for (const song of songs) {
    const { key } = letterOf(song, script);
    const list = buckets.get(key) ?? [];
    list.push(song);
    buckets.set(key, list);
  }
  return LETTERS[script]
    .filter((l) => buckets.has(l.key))
    .map((l) => {
      const list = buckets
        .get(l.key)!
        .sort(
          (a, b) =>
            collators[script].compare(titleIn(a, script), titleIn(b, script)) ||
            a.slug.localeCompare(b.slug),
        );
      return { ...l, songs: list, pages: Math.ceil(list.length / PAGE_SIZE) };
    });
}

/** The songs on page `page` (1-based) of a letter. */
export function pageOf<T>(items: T[], page: number, size = PAGE_SIZE): T[] {
  return items.slice((page - 1) * size, page * size);
}

export function letterPath(script: Script, key: string, page = 1): string {
  const base = `${SCRIPT_BASE[script]}${key}/`;
  return page <= 1 ? base : `${base}${page}/`;
}
