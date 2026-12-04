import type { APIRoute } from "astro";
import { isStaging } from "../lib/staging";

// A staging build (the password-protected review site) blocks every crawler.
export const GET: APIRoute = ({ site }) =>
  new Response(
    isStaging()
      ? "User-agent: *\nDisallow: /\n"
      : `User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap-index.xml", site).href}\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
