import type { APIRoute, GetStaticPaths } from "astro";
import { loadDataset } from "../lib/data";
import { releasedWaves, songEntries, urlsetXml } from "../lib/sitemap";
import type { Wave } from "../lib/waves";

/** One song sitemap per released wave, so each batch can be followed in Search Console. */
export const getStaticPaths = (() =>
  releasedWaves(loadDataset()).map((wave) => ({
    params: { wave: wave.name },
    props: { wave },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ wave: Wave }> = ({ site, props }) =>
  new Response(urlsetXml(songEntries(loadDataset(), props.wave), site!), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
