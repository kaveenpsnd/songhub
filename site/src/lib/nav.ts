import { ROLE_INFO } from "./roles";
import { COLLECTIONS_PATH } from "./urls";

export interface NavLink {
  href: string;
  label: string;
}

/** The header menu, in the order the menu shows it. */
export const MAIN_NAV: NavLink[] = [
  { href: ROLE_INFO.singer.path, label: ROLE_INFO.singer.plural },
  { href: ROLE_INFO.composer.path, label: ROLE_INFO.composer.plural },
  { href: ROLE_INFO.lyricist.path, label: ROLE_INFO.lyricist.plural },
  { href: COLLECTIONS_PATH, label: "Collections" },
];

/** Extra browse links shown in the phone menu and the footer. */
export const BROWSE_NAV: NavLink[] = [
  { href: "/sinhala-a-z/", label: "Sinhala A–Z" },
  { href: "/a-z/", label: "English A–Z" },
];

/** About, contact and legal pages, listed in the footer. */
export const SITE_NAV: NavLink[] = [
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
  { href: "/takedown/", label: "Takedown requests" },
  { href: "/privacy/", label: "Privacy policy" },
  { href: "/disclaimer/", label: "Disclaimer" },
];

/** True when the page at `pathname` sits under the link's section. */
export function isCurrent(link: NavLink, pathname: string): boolean {
  return link.href !== "/" && pathname.startsWith(link.href);
}
