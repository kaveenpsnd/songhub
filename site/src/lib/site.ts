export const SITE_NAME = "SinduHub";
export const SITE_NAME_SI = "සින්දු හබ්";

/** Absolute URL for a site path, always with a trailing slash for pages. */
export function absoluteUrl(pathname: string, site: URL | string): string {
  const url = new URL(pathname, site);
  if (!/\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.endsWith("/")) url.pathname += "/";
  return url.href;
}

/** "Page – SinduHub", or just "SinduHub" for the home page. */
export function pageTitle(title?: string): string {
  return title ? `${title} | ${SITE_NAME}` : SITE_NAME;
}
