import type { APIRoute } from "astro";
import { SITEMAP_FILES, sitemapIndexXml } from "../lib/sitemap";

export const GET: APIRoute = ({ site }) =>
  new Response(sitemapIndexXml(SITEMAP_FILES, site!), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
