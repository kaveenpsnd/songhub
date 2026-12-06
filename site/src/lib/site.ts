export const SITE_NAME = "SinduHub";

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

/**
 * A count rounded down to a round figure, for copy that should not show the
 * exact number: 10,501 → "10,000+", 3,579 → "3,500+". Exact below 10.
 */
export function roundedCount(n: number): string {
  const step = n >= 10000 ? 1000 : n >= 1000 ? 500 : n >= 100 ? 100 : n >= 10 ? 10 : 1;
  const rounded = Math.floor(n / step) * step;
  const text = new Intl.NumberFormat("en-US").format(rounded);
  return rounded < n ? `${text}+` : text;
}
