export type Role = "singer" | "lyricist" | "composer";

export const ROLES: Role[] = ["singer", "lyricist", "composer"];

/** Role hub pages and their labels: credit is the song page label, section the artist page heading. */
export const ROLE_INFO: Record<
  Role,
  { path: string; plural: string; singular: string; credit: string; section: string }
> = {
  singer: {
    path: "/singers/",
    plural: "Singers",
    singular: "Singer",
    credit: "Singer",
    section: "Songs sung",
  },
  lyricist: {
    path: "/lyricists/",
    plural: "Lyricists",
    singular: "Lyricist",
    credit: "Lyrics",
    section: "Lyrics written",
  },
  composer: {
    path: "/composers/",
    plural: "Composers",
    singular: "Composer",
    credit: "Music",
    section: "Music composed",
  },
};
