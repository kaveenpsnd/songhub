import type { Dataset } from "./data";
import type { Artist } from "./schema";
import { groupByLetter, letterPath, pageOf, SCRIPT_BASE, type Script } from "./letters";
import { ROLE_INFO, ROLES } from "./roles";
import { absoluteUrl } from "./site";
import {
  albumIndexed,
  artistIndexed,
  collectionIndexed,
  listIndexed,
  releaseDate,
  songIndexed,
} from "./indexing";
import type { Wave } from "./waves";
import { albumPath, artistPath, collectionPath, COLLECTIONS_PATH, songPath } from "./urls";

export interface SitemapEntry {
  path: string;
  lastmod?: string;
  /** Absolute image URLs for the image sitemap extension. */
  images?: string[];
}

/** The About, Contact, Takedown, Privacy and Disclaimer pages (search and data are noindex). */
export const SITE_PAGES = ["/about/", "/contact/", "/takedown/", "/privacy/", "/disclaimer/"];

/**
 * Sitemap dates are real release dates: the date of the newest released wave
 * that added a song to the page. No date is invented when a wave has none.
 */
const songsOf = (ids: (string | undefined)[], data: Dataset) =>
  ids.map((id) => (id ? data.songsById.get(id) : undefined));

/** Home, role hubs, A–Z pages, collections, site pages and album pages that are indexed. */
export function hubEntries(data: Dataset): SitemapEntry[] {
  const newest = releaseDate(data.songs, data);
  const entries: SitemapEntry[] = [{ path: "/", lastmod: newest }];
  for (const role of ROLES) {
    if (data.artists.some((a) => a.roles.includes(role))) {
      entries.push({ path: ROLE_INFO[role].path, lastmod: newest });
    }
  }
  for (const script of ["en", "si"] as Script[]) {
    const groups = groupByLetter(data.songs, script);
    if (!groups.length) continue;
    entries.push({ path: SCRIPT_BASE[script], lastmod: newest });
    for (const group of groups) {
      for (let page = 1; page <= group.pages; page++) {
        const songs = pageOf(group.songs, page);
        if (!listIndexed(songs, data)) continue;
        entries.push({
          path: letterPath(script, group.key, page),
          lastmod: releaseDate(songs, data),
        });
      }
    }
  }
  const collections = data.collections.filter((c) => collectionIndexed(c, data));
  if (collections.length) entries.push({ path: COLLECTIONS_PATH, lastmod: newest });
  for (const c of collections) {
    entries.push({
      path: collectionPath(c.slug),
      lastmod: releaseDate(songsOf(c.song_ids, data), data),
    });
  }
  for (const path of SITE_PAGES) entries.push({ path });
  for (const album of data.albums.filter((a) => albumIndexed(a, data))) {
    entries.push({
      path: albumPath(album.slug),
      lastmod: releaseDate(songsOf(album.song_ids, data), data),
    });
  }
  return entries;
}

/** Artist pages with enough released songs to be indexed. */
export function artistEntries(data: Dataset): SitemapEntry[] {
  return data.artists
    .filter((a: Artist) => artistIndexed(a, data))
    .map((a) => ({
      path: artistPath(a.slug),
      lastmod: releaseDate(songsOf(Object.values(a.song_ids).flat(), data), data),
    }));
}

/** Released waves that put at least one song in the index, in file order. */
export function releasedWaves(data: Dataset): Wave[] {
  return data.releases.waves.filter(
    (w) => w.released && w.songIds.some((id) => songIndexed(data.songsById.get(id)!, data)),
  );
}

/** One released wave's songs, dated by the wave, with their image when they have one. */
export function songEntries(data: Dataset, wave: Wave): SitemapEntry[] {
  if (!wave.released) return [];
  return wave.songIds
    .flatMap((id) => data.songsById.get(id) ?? [])
    .filter((s) => songIndexed(s, data))
    .map((s) => ({
      path: songPath(s.slug),
      lastmod: wave.release,
      ...(s.image ? { images: [s.image.url] } : {}),
    }));
}

export const songSitemapPath = (wave: Pick<Wave, "name">) => `/sitemap-songs-${wave.name}.xml`;

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function urlsetXml(entries: SitemapEntry[], site: URL | string): string {
  const urls = entries
    .map(
      (e) =>
        `<url><loc>${escape(absoluteUrl(e.path, site))}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}${(e.images ?? []).map((img) => `<image:image><image:loc>${escape(img)}</image:loc></image:image>`).join("")}</url>`,
    )
    .join("\n");
  const imageNs = entries.some((e) => e.images?.length)
    ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
    : "";
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${imageNs}>\n${urls}\n</urlset>\n`;
}

export function sitemapIndexXml(files: string[], site: URL | string): string {
  const items = files
    .map((f) => `<sitemap><loc>${escape(absoluteUrl(f, site))}</loc></sitemap>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}

/** Child sitemaps: hubs, artists, then one per released wave (each well under 50,000 URLs). */
export function sitemapFiles(data: Dataset): string[] {
  return ["/sitemap-hubs.xml", "/sitemap-artists.xml", ...releasedWaves(data).map(songSitemapPath)];
}
