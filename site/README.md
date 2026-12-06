# SinduHub site

The Astro website. Fully static: every page is plain HTML written at build time
from the pipeline's JSON in `data/dist/`. Requires Node 22 and Python 3.

```
cd site
npm install
npm run data:fixture                          # test data: pipeline on tests/fixtures/songs.csv
export SITE_DATA_DIR=.fixture-data SITE_WAVES_FILE=tests/fixtures/waves.json
npm run dev                                   # local preview at http://localhost:4321
```

Without `SITE_DATA_DIR` the site reads `../data/dist`, the output of a real pipeline run,
and without `SITE_WAVES_FILE` it reads the release plan in `../data/waves.json`.

## Commands

| Command                                 | What it does                                                                                                                                                                                   |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run data:fixture`                  | Runs the real pipeline on the fixture CSV into `.fixture-data/`                                                                                                                                |
| `npm run build`                         | Builds the site into `dist/`                                                                                                                                                                   |
| `npm run check`                         | Type checks (`astro check`)                                                                                                                                                                    |
| `npm run lint` / `npm run format:check` | ESLint and Prettier                                                                                                                                                                            |
| `npm test`                              | Unit tests (Vitest)                                                                                                                                                                            |
| `npm run check:pages`                   | Checks every built page: one H1, canonical, `lang="en"`, Sinhala marked `lang="si"`, noindex rules, sitemaps match indexed pages, no placeholder text, no broken internal links, valid JSON-LD |
| `npm run waves`                         | Prints how many songs each release wave holds and which are released                                                                                                                           |
| `npm run test:e2e`                      | Playwright smoke tests and screenshots at 390, 768 and 1440px (needs a build)                                                                                                                  |
| `npm run lhci`                          | Lighthouse on mobile (needs a build)                                                                                                                                                           |

## Settings

| Setting     | Where                             | Default                |
| ----------- | --------------------------------- | ---------------------- |
| Live domain | `SITE_URL`, or `astro.config.mjs` | `https://sinduhub.com` |
| Data folder | `SITE_DATA_DIR`                   | `../data/dist`         |
| Waves file  | `SITE_WAVES_FILE`                 | `../data/waves.json`   |
| Build date  | `SITE_RELEASE_DATE`               | today (UTC)            |
| Review site | `SITE_STAGING=1`                  | off                    |

## Release waves

Songs reach search engines in waves. `data/waves.json` lists them in order:

```json
{
  "waves": [
    { "name": "wave-1", "release": "2026-12-15", "songs": { "top": 1000 } },
    {
      "name": "wave-2",
      "release": "2027-01-05",
      "songs": { "singers": ["sunil-perera"], "slugs": ["sanda-eliya"], "top": 2000 }
    }
  ]
}
```

- `slugs` and `singers` pin those songs to the wave. `top` then fills each wave, in order, with the most complete songs no wave has taken.
- Only songs the pipeline marks indexable go into waves. A wave with no `release` date is planned but not released.
- Every page is always built. A song is indexed only once its wave's date has passed on the day the site is built, so a scheduled wave goes live with the first build on or after its date.
- Singer, album, collection and A–Z pages are indexed only when enough of their songs are released (2 for a singer, 1 for the others).
- Each released wave gets its own sitemap, `/sitemap-songs-<name>.xml`, dated by the wave's release date. Pages never carry an invented date.
- A name that matches no song or singer, a song named in two waves, or a missing waves file stops the build.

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

## Deploy

`.github/workflows/deploy-review.yml` builds the site from the real data and copies it
to the review site, `https://dev.sinduhub.com`, on every push to `main`. Setting
`SITE_STAGING=1` makes `robots.txt` disallow every crawler.

`.github/workflows/deploy-prod.yml` builds the live site, `https://sinduhub.com`, without
`SITE_STAGING`. It runs by hand and once a day, so each release wave in `data/waves.json`
goes out on its date. See `deploy/README.md`.
