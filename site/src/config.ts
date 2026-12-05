/**
 * Site-wide settings. Change these here; nothing else in the code needs to move.
 */

/**
 * "full" shows every line of the lyrics; "excerpt" shows the first stanza only.
 * Full text is on for staging review. Decide before anything goes public.
 */
export const LYRICS_MODE: "full" | "excerpt" = "full";

/** Where contact emails go, and the fallback when the contact form is not set up. */
export const CONTACT_EMAIL = "contact@sinduhub.com";

/**
 * Data source credit required by the ODbL licence. Fill in `name` and `url`
 * to name and link the source; until then the credit names only the licence.
 */
export const SOURCE_CREDIT: { name?: string; url?: string } = {};

export const ODBL_URL = "https://opendatacommons.org/licenses/odbl/1-0/";

/** Image size assumed when the data has no width and height (the standard 4:5 song image). */
export const DEFAULT_IMAGE_SIZE = { width: 1080, height: 1350 };

/**
 * Formspree form id (the part after formspree.io/f/). Empty means the contact
 * page shows only the email link.
 */
export const FORMSPREE_FORM_ID = "";

/**
 * Social media profiles shown in the footer. Fill in a full https:// URL to
 * show that icon; an empty value leaves the icon out.
 */
export const SOCIAL_LINKS: { facebook: string; instagram: string; linkedin: string } = {
  facebook: "",
  instagram: "",
  linkedin: "",
};
