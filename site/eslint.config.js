import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";

export default [
  {
    ignores: [
      "dist/",
      ".astro/",
      ".fixture-data/",
      "test-results/",
      "playwright-report/",
      ".lighthouseci/",
    ],
  },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
];
