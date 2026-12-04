/** Site paths. Every page path ends with a slash (trailingSlash: "always"). */
export const homePath = () => "/";
export const songPath = (slug: string) => `/songs/${slug}/`;
export const artistPath = (slug: string) => `/artists/${slug}/`;
export const albumPath = (slug: string) => `/albums/${slug}/`;
export const COLLECTIONS_PATH = "/collections/";
export const collectionPath = (slug: string) => `${COLLECTIONS_PATH}${slug}/`;

/** Page 1 lives at the base path; later pages at {base}{n}/. */
export function pagedPath(base: string, page: number): string {
  return page <= 1 ? base : `${base}${page}/`;
}
