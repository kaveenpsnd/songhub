import type { APIRoute } from "astro";
import { loadDataset } from "../lib/data";
import { sitemapFiles, sitemapIndexXml } from "../lib/sitemap";

export const GET: APIRoute = ({ site }) =>
  new Response(sitemapIndexXml(sitemapFiles(loadDataset()), site!), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
