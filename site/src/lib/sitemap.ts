import type { Dataset } from "./data";
import type { Artist } from "./schema";
import { groupByLetter, letterPath, SCRIPT_BASE, type Script } from "./letters";
import { ROLE_INFO, ROLES } from "./roles";
import { absoluteUrl } from "./site";
import { collectionIndexable } from "./collections";
import { albumPath, artistPath, collectionPath, COLLECTIONS_PATH, songPath } from "./urls";

export interface SitemapEntry {
  path: string;
  lastmod?: string;
  /** Absolute image URLs for the image sitemap extension. */
  images?: string[];
}

/** The newest updated_at among songs, as a date (YYYY-MM-DD). */
function latest(dates: (string | undefined)[]): string | undefined {
  const sorted = dates.filter((d): d is string => !!d).sort();
  return sorted.length ? sorted[sorted.length - 1].slice(0, 10) : undefined;
}

/** Home, role hubs, A–Z pages in both scripts and album pages. */
/** The About, Data, Contact, Takedown and Privacy pages (search is noindex). */
export const SITE_PAGES = ["/about/", "/data/", "/contact/", "/takedown/", "/privacy/"];

export function hubEntries(data: Dataset): SitemapEntry[] {
  const newest = latest(data.songs.map((s) => s.updated_at));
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
        entries.push({
          path: letterPath(script, group.key, page),
          lastmod: latest(group.songs.map((s) => s.updated_at)),
        });
      }
    }
  }
  const collections = data.collections.filter(collectionIndexable);
  if (collections.length) entries.push({ path: COLLECTIONS_PATH, lastmod: newest });
  for (const c of collections) {
    entries.push({
      path: collectionPath(c.slug),
      lastmod: latest(c.song_ids.map((id) => data.songsById.get(id)?.updated_at)),
    });
  }
  for (const path of SITE_PAGES) entries.push({ path });
  for (const album of data.albums.filter((a) => a.has_page)) {
    entries.push({
      path: albumPath(album.slug),
      lastmod: latest(album.song_ids.map((id) => data.songsById.get(id)?.updated_at)),
    });
  }
  return entries;
}

/** Artist pages that are indexable (hub_indexable). */
export function artistEntries(data: Dataset): SitemapEntry[] {
  return data.artists
    .filter((a: Artist) => a.hub_indexable)
    .map((a) => ({
      path: artistPath(a.slug),
      lastmod: latest(
        Object.values(a.song_ids)
          .flat()
          .map((id) => data.songsById.get(id ?? "")?.updated_at),
      ),
    }));
}

/** Indexable songs, with their image when they have one. */
export function songEntries(data: Dataset): SitemapEntry[] {
  return data.songs
    .filter((s) => s.index)
    .map((s) => ({
      path: songPath(s.slug),
      lastmod: s.updated_at?.slice(0, 10),
      ...(s.image ? { images: [s.image.url] } : {}),
    }));
}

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

/** Child sitemaps. One song sitemap holds up to 50,000 URLs, far above the catalogue. */
export const SITEMAP_FILES = ["/sitemap-hubs.xml", "/sitemap-artists.xml", "/sitemap-songs.xml"];
