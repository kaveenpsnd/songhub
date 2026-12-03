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
  { name: "song-full", path: "/songs/sanda-eliya/" },
  { name: "song-singers-only", path: "/songs/1990-nostalgia/" },
  { name: "song-near-duplicate", path: "/songs/sanda-eliya-live/" },
  { name: "song-no-singer", path: "/songs/nameless-melody/" },
  {
    name: "song-long-title",
    path: "/songs/ape-gamata-wassa-wahina-kale-mal-pipena-sanda-eliye-kumudu-mal-pokuna-langa/",
  },
  { name: "404", path: "/no-such-page/" },
] as const;
