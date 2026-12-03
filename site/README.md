# SinduHub site

The Astro website. Fully static: every page is plain HTML written at build time
from the pipeline's JSON in `data/dist/`. Requires Node 22 and Python 3.

```
cd site
npm install
npm run data:fixture                          # test data: pipeline on tests/fixtures/songs.csv
SITE_DATA_DIR=.fixture-data npm run dev       # local preview at http://localhost:4321
```

Without `SITE_DATA_DIR` the site reads `../data/dist`, the output of a real pipeline run.

## Commands

| Command                                 | What it does                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run data:fixture`                  | Runs the real pipeline on the fixture CSV into `.fixture-data/`                                                                      |
| `npm run build`                         | Builds the site into `dist/`                                                                                                         |
| `npm run check`                         | Type checks (`astro check`)                                                                                                          |
| `npm run lint` / `npm run format:check` | ESLint and Prettier                                                                                                                  |
| `npm test`                              | Unit tests (Vitest)                                                                                                                  |
| `npm run check:pages`                   | Checks every built page: one H1, canonical, `lang="si"`, noindex rules, no placeholder text, no broken internal links, valid JSON-LD |
| `npm run test:e2e`                      | Playwright smoke tests and screenshots at 390, 768 and 1440px (needs a build)                                                        |
| `npm run lhci`                          | Lighthouse on mobile (needs a build)                                                                                                 |

## Settings

| Setting     | Where                             | Default                |
| ----------- | --------------------------------- | ---------------------- |
| Live domain | `SITE_URL`, or `astro.config.mjs` | `https://sinduhub.com` |
| Data folder | `SITE_DATA_DIR`                   | `../data/dist`         |

## Layout

| Path                                            | Contents                                                                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `src/lib/`                                      | Page logic as plain TypeScript (data loading, schema, helpers), unit tested                                        |
| `src/components/`, `src/layouts/`, `src/pages/` | Astro templates                                                                                                    |
| `src/styles/global.css`                         | Design tokens from `DESIGN.md`, Tailwind, self-hosted fonts                                                        |
| `scripts/check-pages.mjs`                       | The built-page checks                                                                                              |
| `tests/fixtures/songs.csv`                      | About 40 made-up songs covering the edge cases (no singer, near-duplicate, image, broken image value, long titles) |
| `tests/unit/`, `tests/e2e/`                     | Vitest and Playwright tests                                                                                        |

## CI

`.github/workflows/site.yml` runs on every pull request and push to `main`: lint and
types, unit tests, the fixture build with page checks, Playwright with screenshots,
and Lighthouse. Screenshots, the built site and Lighthouse reports can be downloaded
from each run. If `data/raw/songs.csv` is committed, one more job builds and checks
the site with the real data.
