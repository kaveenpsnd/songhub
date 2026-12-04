/**
 * The record shapes written by pipeline/build_dataset.py (see pipeline/README.md).
 * Optional keys are missing when empty, never empty strings, so `.optional()`
 * is used throughout and empty strings are rejected.
 */
import { z } from "zod";

const text = z.string().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "not a lowercase hyphenated slug");

export const personSchema = z.object({
  id: text,
  name: text.optional(),
  name_si: text.optional(),
  slug: slug.optional(),
});

export const songSchema = z.object({
  id: text,
  src_id: text.optional(),
  slug,
  title_si: text.optional(),
  title_en: text.optional(),
  first_letter_si: text.optional(),
  first_letter_en: text.optional(),
  singers: z.array(personSchema).min(1).optional(),
  lyricist: personSchema.optional(),
  composer: personSchema.optional(),
  album: z.object({ slug, name: text }).optional(),
  /** Category names from the credits, e.g. Stage Drama Songs. */
  collections: z
    .array(z.object({ slug, name: text.optional(), name_si: text.optional() }))
    .min(1)
    .optional(),
  youtube: z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{11}$/), url: z.url() }).optional(),
  youtube_link_raw: text.optional(),
  image: z
    .object({
      url: z.url(),
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional(),
    })
    .optional(),
  image_raw: text.optional(),
  artist_names: text.optional(),
  artist_names_si: text.optional(),
  lyrics: z.string(),
  lyrics_line_count: z.number().int().nonnegative(),
  status: text.optional(),
  updated_at: text.optional(),
  index: z.boolean(),
  noindex_reasons: z.array(text).min(1).optional(),
  completeness_score: z.number(),
  duplicate_of: text.optional(),
  duplicate_similarity: z.number().optional(),
  duplicates: z.array(text).min(1).optional(),
  related_song_ids: z.array(text).optional(),
});

export const artistSchema = z.object({
  id: text,
  slug,
  name: text.optional(),
  name_si: text.optional(),
  roles: z.array(z.enum(["singer", "lyricist", "composer"])).min(1),
  song_ids: z.partialRecord(z.enum(["singer", "lyricist", "composer"]), z.array(text)),
  song_count: z.number().int().positive(),
  indexable_song_count: z.number().int().nonnegative(),
  hub_indexable: z.boolean(),
  top_collaborators: z
    .array(z.object({ id: text, song_count: z.number().int().positive() }))
    .optional(),
  album_slugs: z.array(slug).optional(),
});

export const albumSchema = z.object({
  slug,
  name: text,
  song_ids: z.array(text).min(1),
  artist_ids: z.array(text).optional(),
  song_count: z.number().int().positive(),
  indexable_song_count: z.number().int().nonnegative(),
  has_page: z.boolean(),
});

export const collectionSchema = z.object({
  slug,
  name: text.optional(),
  name_si: text.optional(),
  song_ids: z.array(text).min(1),
  song_count: z.number().int().positive(),
  indexable_song_count: z.number().int().nonnegative(),
});

export type Person = z.infer<typeof personSchema>;
export type Collection = z.infer<typeof collectionSchema>;
export type Song = z.infer<typeof songSchema>;
export type Artist = z.infer<typeof artistSchema>;
export type Album = z.infer<typeof albumSchema>;
