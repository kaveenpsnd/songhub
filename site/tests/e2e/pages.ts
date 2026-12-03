/** Page types checked by the smoke tests and screenshots. Grows with each PR. */
export const PAGES = [
  { name: "home", path: "/" },
  { name: "404", path: "/no-such-page/" },
] as const;
