/**
 * The derived song data offered under the ODbL (linked from the About page): titles and
 * credits only, never the lyrics.
 */
import type { Dataset } from "./data";
import type { Person, Song } from "./schema";
import { absoluteUrl } from "./site";
import { songPath } from "./urls";

export interface ExportRow {
  id: string;
  slug: string;
  url: string;
  title_si: string;
  title_en: string;
  singers: string;
  singers_si: string;
  lyricist: string;
  lyricist_si: string;
  composer: string;
  composer_si: string;
  album: string;
  collections: string;
  updated_at: string;
}

export const EXPORT_COLUMNS: (keyof ExportRow)[] = [
  "id",
  "slug",
  "url",
  "title_si",
  "title_en",
  "singers",
  "singers_si",
  "lyricist",
  "lyricist_si",
  "composer",
  "composer_si",
  "album",
  "collections",
  "updated_at",
];

const en = (people: (Person | undefined)[]) =>
  people.flatMap((p) => (p?.name ? [p.name] : [])).join("; ");
const si = (people: (Person | undefined)[]) =>
  people.flatMap((p) => (p?.name_si ? [p.name_si] : [])).join("; ");

/** One row per song that has a page of its own (near-duplicates included). */
export function exportRows(data: Pick<Dataset, "songs">, site: URL | string): ExportRow[] {
  return data.songs.map((s: Song) => ({
    id: s.id,
    slug: s.slug,
    url: absoluteUrl(songPath(s.slug), site),
    title_si: s.title_si ?? "",
    title_en: s.title_en ?? "",
    singers: en(s.singers ?? []),
    singers_si: si(s.singers ?? []),
    lyricist: en([s.lyricist]),
    lyricist_si: si([s.lyricist]),
    composer: en([s.composer]),
    composer_si: si([s.composer]),
    album: s.album?.name ?? "",
    collections: (s.collections ?? []).flatMap((c) => (c.name ? [c.name] : [])).join("; "),
    updated_at: s.updated_at ?? "",
  }));
}

/** RFC 4180 CSV with a header row, UTF-8 with a BOM so spreadsheet apps read Sinhala. */
export function toCsv(rows: ExportRow[]): string {
  const cell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [
    EXPORT_COLUMNS.join(","),
    ...rows.map((r) => EXPORT_COLUMNS.map((c) => cell(r[c])).join(",")),
  ];
  return `﻿${lines.join("\r\n")}\r\n`;
}
