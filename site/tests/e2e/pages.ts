/** Page types checked by the smoke tests and screenshots. Grows with each PR. */
export const PAGES = [
  { name: "home", path: "/" },
  { name: "artist", path: "/artists/sunil-perera-test/" },
  { name: "artist-long", path: "/artists/sihina-prolific-test/" },
  { name: "singers", path: "/singers/" },
  { name: "az-index", path: "/akaradiya/" },
  { name: "az-letter", path: "/akaradiya/sa/" },
  { name: "az-letter-en-page2", path: "/a-z/s/2/" },
  { name: "album", path: "/albums/sanda-gee-test-album/" },
  { name: "artist-english-only", path: "/artists/jo/" },
  {
    name: "album-long-name",
    path: "/albums/sanda-eliye-gee-sangrahaya-volume-two-remastered-anniversary-collection/",
  },
  { name: "404", path: "/no-such-page/" },
] as const;
