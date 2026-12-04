/**
 * The site's own text is English (pages are lang="en"). Data from the song
 * export keeps its language, so anything Sinhala is marked lang="si".
 */
export type Lang = "si" | "en";

const SINHALA = /[\u0D80-\u0DFF]/;

/** "si" when the text has any Sinhala letter, else "en". */
export const langOf = (text: string | undefined): Lang =>
  text && SINHALA.test(text) ? "si" : "en";

/** The lang attribute for data text: "si" for Sinhala, nothing for English (the page default). */
export const dataLang = (text: string | undefined): "si" | undefined =>
  langOf(text) === "si" ? "si" : undefined;
