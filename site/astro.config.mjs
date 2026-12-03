// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// The live domain. Change it here (or with SITE_URL) when the domain is ready.
const SITE_URL = process.env.SITE_URL ?? "https://sinduhub.com";

export default defineConfig({
  site: SITE_URL,
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
  compressHTML: true,
  vite: {
    plugins: [tailwindcss()],
  },
});
