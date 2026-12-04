/**
 * True when building the review site (SITE_STAGING=1). A staging build tells
 * every crawler to stay out. The server adds an X-Robots-Tag header as well.
 */
export function isStaging(env: Record<string, string | undefined> = process.env): boolean {
  return ["1", "true", "yes"].includes((env.SITE_STAGING ?? "").toLowerCase());
}
