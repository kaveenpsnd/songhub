/**
 * Release waves: which songs search engines may index, and from when.
 *
 * `data/waves.json` lists waves in order. Waves only ever pick songs the
 * pipeline marks indexable, and a song belongs to one wave:
 *
 *   { "waves": [
 *     { "name": "wave-1", "release": "2026-12-15", "songs": { "top": 1000 } },
 *     { "name": "wave-2", "release": "2027-01-05", "singers": ["sunil-perera"], "songs": { "slugs": ["sanda-eliya"] } }
 *   ] }
 *
 * - `slugs`: these songs (a song may be named in one wave only).
 * - `singers`: every song these artists sing that an earlier wave did not pin.
 * - `top`: the N most complete songs that no wave has pinned or taken yet.
 *   Pins (slugs and singers) are placed first, then `top` fills each wave in
 *   file order.
 *
 * A wave is released once its `release` date (YYYY-MM-DD) is today or earlier
 * on the day the site is built. A wave with no date is planned, not released.
 * Released songs get the wave's date as their sitemap date; no date is ever
 * invented.
 *
 * This file imports nothing from the site at runtime, so the wave report
 * script can run it with plain Node.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be a lowercase slug");

const waveSchema = z
  .object({
    name: slug,
    release: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "must be a date like 2026-12-15")
      .optional(),
    songs: z
      .object({
        top: z.number().int().positive().optional(),
        slugs: z.array(slug).min(1).optional(),
        singers: z.array(slug).min(1).optional(),
      })
      .strict(),
  })
  .strict()
  .refine((w) => w.songs.top || w.songs.slugs || w.songs.singers, {
    message: "picks no songs: give songs.top, songs.slugs or songs.singers",
  });

export const wavesFileSchema = z.object({ waves: z.array(waveSchema).min(1) }).strict();

export type WaveSpec = z.infer<typeof waveSchema>;

/** The parts of a song and artist that wave selection needs. */
export interface WaveSong {
  id: string;
  slug: string;
  index: boolean;
  completeness_score: number;
  title_si?: string;
  title_en?: string;
}
export interface WaveArtist {
  slug: string;
  song_ids: { singer?: string[] };
}

export interface Wave {
  name: string;
  release?: string;
  released: boolean;
  songIds: string[];
}

export interface Releases {
  waves: Wave[];
  /** The wave a song belongs to, when it is in one. */
  waveOf(songId: string): Wave | undefined;
  /** True when the song's wave is released. */
  released(songId: string): boolean;
}

export class WavesError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WavesError";
  }
}

/** Unit tests that skip the waves file treat every indexable song as released, in one undated wave. */
export const ALL_WAVE = "all";

function releasesFrom(waves: Wave[]): Releases {
  const byId = new Map<string, Wave>();
  for (const wave of waves) for (const id of wave.songIds) byId.set(id, wave);
  return {
    waves,
    waveOf: (id) => byId.get(id),
    released: (id) => byId.get(id)?.released ?? false,
  };
}

export function allReleased(songs: WaveSong[]): Releases {
  return releasesFrom([
    {
      name: ALL_WAVE,
      released: true,
      songIds: songs.filter((s) => s.index).map((s) => s.id),
    },
  ]);
}

const byCompleteness = (a: WaveSong, b: WaveSong) =>
  b.completeness_score - a.completeness_score ||
  (a.title_si ?? a.title_en ?? "").localeCompare(b.title_si ?? b.title_en ?? "", "si") ||
  a.id.localeCompare(b.id);

/** Assigns songs to waves. Names in the file that match nothing stop the build. */
export function resolveWaves(
  raw: unknown,
  songs: WaveSong[],
  artists: WaveArtist[],
  today: string,
  file = "waves.json",
): Releases {
  const parsed = wavesFileSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".") || "(file)"}: ${i.message}`)
      .join("\n");
    throw new WavesError(`${file} does not match the waves format:\n${issues}`);
  }
  const specs = parsed.data.waves;
  const names = specs.map((w) => w.name);
  const repeated = names.find((n, i) => names.indexOf(n) !== i);
  if (repeated) throw new WavesError(`${file} names wave "${repeated}" twice.`);
  if (names.includes(ALL_WAVE)) throw new WavesError(`${file}: "${ALL_WAVE}" is reserved.`);

  const songsBySlug = new Map(songs.map((s) => [s.slug, s]));
  const artistsBySlug = new Map(artists.map((a) => [a.slug, a]));
  const songsById = new Map(songs.map((s) => [s.id, s]));
  const taken = new Set<string>();
  const ranked = songs.filter((s) => s.index).sort(byCompleteness);

  // Songs named by slug or singer are pinned to their wave first; `top` then
  // fills each wave, in file order, from the songs no wave has taken.
  const picked = specs.map(() => [] as string[]);
  const take = (i: number, song: WaveSong) => {
    if (!song.index || taken.has(song.id)) return;
    taken.add(song.id);
    picked[i].push(song.id);
  };
  const pinnedBy = new Map<string, string>();
  specs.forEach((spec, i) => {
    for (const s of spec.songs.slugs ?? []) {
      const song = songsBySlug.get(s);
      if (!song) throw new WavesError(`${file}: wave "${spec.name}" names unknown song "${s}".`);
      const other = pinnedBy.get(song.id);
      if (other && other !== spec.name) {
        throw new WavesError(
          `${file}: song "${s}" is named in both "${other}" and "${spec.name}".`,
        );
      }
      pinnedBy.set(song.id, spec.name);
      take(i, song);
    }
    for (const a of spec.songs.singers ?? []) {
      const artist = artistsBySlug.get(a);
      if (!artist) {
        throw new WavesError(`${file}: wave "${spec.name}" names unknown singer "${a}".`);
      }
      for (const id of artist.song_ids.singer ?? []) {
        const song = songsById.get(id);
        if (song) take(i, song);
      }
    }
  });
  specs.forEach((spec, i) => {
    let left = spec.songs.top ?? 0;
    for (const song of ranked) {
      if (left === 0) break;
      if (taken.has(song.id)) continue;
      take(i, song);
      left--;
    }
  });

  const waves = specs.map((spec, i): Wave => ({
    name: spec.name,
    release: spec.release,
    released: !!spec.release && spec.release <= today,
    songIds: picked[i],
  }));
  return releasesFrom(waves);
}

/** Today's date (YYYY-MM-DD, UTC), or SITE_RELEASE_DATE when set. */
export function buildDate(env: NodeJS.ProcessEnv = process.env, now = new Date()): string {
  const date = env.SITE_RELEASE_DATE ?? now.toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new WavesError(`SITE_RELEASE_DATE must be a date like 2026-12-15, not "${date}".`);
  }
  return date;
}

/** Where the waves file lives. SITE_WAVES_FILE wins; the default is the repo's data/waves.json. */
export function wavesFile(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd()): string {
  return path.resolve(cwd, env.SITE_WAVES_FILE ?? "../data/waves.json");
}

/** Reads and resolves the waves file. A missing file stops the build rather than release everything. */
export function loadReleases(
  file: string,
  songs: WaveSong[],
  artists: WaveArtist[],
  today: string,
): Releases {
  let raw: string;
  try {
    raw = readFileSync(file, "utf-8");
  } catch {
    throw new WavesError(
      `Missing ${file}. Every build needs a waves file; point SITE_WAVES_FILE at one ` +
        `(tests/fixtures/waves.json for test data).`,
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (err) {
    throw new WavesError(`${file} is not valid JSON: ${(err as Error).message}`);
  }
  return resolveWaves(json, songs, artists, today, file);
}
