import { absoluteUrl } from "./site";

export interface Crumb {
  name: string;
  /** Leave out for the current page (the last crumb). */
  path?: string;
  lang?: string;
}

export const HOME_CRUMB: Crumb = { name: "මුල් පිටුව", path: "/" };

/** schema.org BreadcrumbList matching the visible breadcrumb. */
export function breadcrumbJsonLd(crumbs: Crumb[], currentPath: string, site: URL | string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path ?? currentPath, site),
    })),
  };
}
