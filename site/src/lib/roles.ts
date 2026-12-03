export type Role = "singer" | "lyricist" | "composer";

export const ROLES: Role[] = ["singer", "lyricist", "composer"];

/** Role hub pages and their Sinhala names. */
export const ROLE_INFO: Record<
  Role,
  { path: string; plural: string; singular: string; credit: string; english: string }
> = {
  singer: {
    path: "/singers/",
    plural: "ගායකයෝ",
    singular: "ගායක",
    credit: "ගායනය",
    english: "Singers",
  },
  lyricist: {
    path: "/lyricists/",
    plural: "පද රචකයෝ",
    singular: "පද රචක",
    credit: "පද රචනය",
    english: "Lyricists",
  },
  composer: {
    path: "/composers/",
    plural: "සංගීතඥයෝ",
    singular: "සංගීතඥ",
    credit: "සංගීතය",
    english: "Composers",
  },
};
