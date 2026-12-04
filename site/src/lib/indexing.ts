/**
 * What search engines may index. The pipeline decides which songs are good
 * enough (`song.index`); the waves file decides when they are released. Hub
 * pages follow their songs, so nothing points search engines at a page whose
 * songs are all still held back.
 */
import type { Dataset } from "./data";
import type { Album, Artist, Collection, Song } from "./schema";

/** Same threshold as the pipeline's hub_indexable: 2 or more indexable songs. */
export const ARTIST_HUB_MIN_INDEXABLE = 2;

type Releases = Pick<Dataset, "releases">;

export const songIndexed = (song: Song, data: Releases): boolean =>
  song.index && data.releases.released(song.id);

const indexedIds = (ids: string[], data: Pick<Dataset, "releases" | "songsById">) =>
  ids.filter((id) => {
    const song = data.songsById.get(id);
    return !!song && songIndexed(song, data);
  });

/** An artist's distinct indexed songs, across every role. */
export function artistIndexedSongCount(
  artist: Artist,
  data: Pick<Dataset, "releases" | "songsById">,
): number {
  const ids = new Set(Object.values(artist.song_ids).flat() as string[]);
  return indexedIds([...ids], data).length;
}

export const artistIndexed = (artist: Artist, data: Pick<Dataset, "releases" | "songsById">) =>
  artistIndexedSongCount(artist, data) >= ARTIST_HUB_MIN_INDEXABLE;

export const albumIndexed = (album: Album, data: Pick<Dataset, "releases" | "songsById">) =>
  album.has_page && indexedIds(album.song_ids, data).length > 0;

export const collectionIndexed = (
  collection: Collection,
  data: Pick<Dataset, "releases" | "songsById">,
) => indexedIds(collection.song_ids, data).length > 0;

/** A list page (an A–Z letter page) is indexed when it shows at least one indexed song. */
export const listIndexed = (songs: Song[], data: Releases) =>
  songs.some((s) => songIndexed(s, data));

/**
 * The newest release date among the indexed songs given: the date a page
 * last gained a released song. Undefined when none has a dated wave.
 */
export function releaseDate(songs: (Song | undefined)[], data: Releases): string | undefined {
  let newest: string | undefined;
  for (const song of songs) {
    if (!song || !songIndexed(song, data)) continue;
    const date = data.releases.waveOf(song.id)?.release;
    if (date && (!newest || date > newest)) newest = date;
  }
  return newest;
}
