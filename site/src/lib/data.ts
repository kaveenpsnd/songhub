/**
 * Loads the pipeline's JSON once per build and checks it against the schema.
 * A missing file, a renamed key or a broken reference stops the build with a
 * message that names the file, the record and the field.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  albumSchema,
  artistSchema,
  collectionSchema,
  songSchema,
  type Album,
  type Artist,
  type Collection,
  type Song,
} from "./schema";
import { allReleased, buildDate, loadReleases, wavesFile, type Releases } from "./waves";

export interface Dataset {
  songs: Song[];
  artists: Artist[];
  albums: Album[];
  collections: Collection[];
  songsById: Map<string, Song>;
  artistsById: Map<string, Artist>;
  /** Which songs are released for indexing (data/waves.json). */
  releases: Releases;
}

export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataError";
  }
}

/** Where the pipeline output lives. SITE_DATA_DIR wins; the default is the repo's data/dist. */
export function dataDir(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd()): string {
  return path.resolve(cwd, env.SITE_DATA_DIR ?? "../data/dist");
}

function readJson(dir: string, file: string): unknown {
  const full = path.join(dir, file);
  let raw: string;
  try {
    raw = readFileSync(full, "utf-8");
  } catch {
    throw new DataError(
      `Missing ${full}. Run the data pipeline first (npm run data:fixture for test data), ` +
        `or point SITE_DATA_DIR at its output.`,
    );
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new DataError(`${full} is not valid JSON: ${(err as Error).message}`);
  }
}

function parseList<T>(
  dir: string,
  file: string,
  schema: z.ZodType<T>,
  label: (r: unknown) => string,
): T[] {
  const data = readJson(dir, file);
  if (!Array.isArray(data)) throw new DataError(`${file} must be a JSON array.`);
  return data.map((record, i) => {
    const result = schema.safeParse(record);
    if (!result.success) {
      const issues = result.error.issues
        .map((issue) => `  - ${issue.path.join(".") || "(record)"}: ${issue.message}`)
        .join("\n");
      throw new DataError(
        `${file} record ${i} (${label(record)}) does not match the schema:\n${issues}`,
      );
    }
    return result.data;
  });
}

const idOf = (r: unknown) => {
  const rec = (r ?? {}) as Record<string, unknown>;
  return String(rec.slug ?? rec.id ?? "no id");
};

/**
 * Reads and checks the pipeline output. Without `release`, every indexable song
 * counts as released (unit tests); builds pass the waves file and date.
 */
export function parseDataset(dir: string, release?: { file: string; today: string }): Dataset {
  const songs = parseList(dir, "songs.json", songSchema, idOf);
  const artists = parseList(dir, "artists.json", artistSchema, idOf);
  const albums = parseList(dir, "albums.json", albumSchema, idOf);
  const collections = parseList(dir, "collections.json", collectionSchema, idOf);
  const collectionSlugs = new Set(collections.map((c) => c.slug));

  const songsById = new Map(songs.map((s) => [s.id, s]));
  const artistsById = new Map(artists.map((a) => [a.id, a]));
  if (songsById.size !== songs.length) throw new DataError("songs.json has repeated song ids.");
  if (new Set(songs.map((s) => s.slug)).size !== songs.length) {
    throw new DataError("songs.json has repeated song slugs.");
  }

  // Every reference must resolve, or a page would link to nothing.
  for (const song of songs) {
    for (const id of song.related_song_ids ?? []) {
      if (!songsById.has(id))
        throw new DataError(`Song ${song.slug} links to unknown related song ${id}.`);
    }
    if (song.duplicate_of && !songsById.has(song.duplicate_of)) {
      throw new DataError(`Song ${song.slug} is a duplicate of unknown song ${song.duplicate_of}.`);
    }
    for (const c of song.collections ?? []) {
      if (!collectionSlugs.has(c.slug)) {
        throw new DataError(`Song ${song.slug} is in unknown collection ${c.slug}.`);
      }
    }
    for (const person of [...(song.singers ?? []), song.lyricist, song.composer]) {
      if (person && !artistsById.has(person.id)) {
        throw new DataError(`Song ${song.slug} credits unknown artist ${person.id}.`);
      }
    }
  }
  for (const artist of artists) {
    for (const ids of Object.values(artist.song_ids)) {
      for (const id of ids ?? []) {
        if (!songsById.has(id))
          throw new DataError(`Artist ${artist.slug} lists unknown song ${id}.`);
      }
    }
  }
  for (const album of albums) {
    for (const id of album.song_ids) {
      if (!songsById.has(id)) throw new DataError(`Album ${album.slug} lists unknown song ${id}.`);
    }
  }

  for (const collection of collections) {
    for (const id of collection.song_ids) {
      if (!songsById.has(id))
        throw new DataError(`Collection ${collection.slug} lists unknown song ${id}.`);
    }
  }

  const releases = release
    ? loadReleases(release.file, songs, artists, release.today)
    : allReleased(songs);
  return { songs, artists, albums, collections, songsById, artistsById, releases };
}

let cached: Dataset | undefined;

/** The dataset for this build, loaded and checked on first use. */
export function loadDataset(): Dataset {
  cached ??= parseDataset(dataDir(), { file: wavesFile(), today: buildDate() });
  return cached;
}
