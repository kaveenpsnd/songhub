import type { APIRoute } from "astro";
import { loadDataset } from "../lib/data";
import { songEntries, urlsetXml } from "../lib/sitemap";

export const GET: APIRoute = ({ site }) =>
  new Response(urlsetXml(songEntries(loadDataset()), site!), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
