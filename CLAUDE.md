# CLAUDE.md

Guidance for Claude Code sessions working in this repository.

## What this repo is

SinduHub, a Sinhala song lyrics site.

- `pipeline/` (Python) turns the song CSV into the site's dataset in `data/dist/`. See `pipeline/README.md` for the record shape.
- `site/` (Astro, fully static) reads `data/dist/` at build time and writes every page as plain HTML. Song content is written into the HTML at build time; the browser never fetches it.
- `DESIGN.md` is the design contract for every page.

## Commands

Run from `site/` (details in `site/README.md`):

```
npm ci && npm run data:fixture
export SITE_DATA_DIR=.fixture-data SITE_WAVES_FILE=tests/fixtures/waves.json
npm run check && npm run lint && npm run format:check && npm test
npm run build && npm run check:pages && npm run test:e2e
```

`npm run test:e2e` writes screenshots to `site/test-results/screenshots/`. Pipeline tests: `python3 -m unittest discover -s pipeline/tests`.

## Design rules

- **Follow `DESIGN.md`.** It is the single source of truth for colours, type, spacing, tap targets, credits and components. If a design reference (such as a Stitch screen) disagrees with it, `DESIGN.md` wins.
- Never show placeholder text for missing data ("Unknown", "N/A", empty labels, dashes). Leave the element out.
- The interface is English (labels, headings, messages, titles, URLs). Song data stays as the dataset has it, and Sinhala data is marked `lang="si"` on `lang="en"` pages.
- Tap targets are at least 44 × 44px. Body text 17px, credits 15px, lyrics 18px by default.
- Use only the design skills in `.claude/skills/`. Do not install or use generic design-generation skills (frontend-design, Hallmark, Taste Skill, UI/UX Pro Max, huashu-design, Interface Design) or animation skills. They fight SinduHub's chosen look.

## Before opening a PR that changes the UI

1. Run the `web-design-guidelines` skill on the changed components and pages, and fix what it finds.
2. Run `break-ui` on any component that renders data (long Sinhala titles, many singers, missing credits, empty lists). Use `mobile-native` for phone-specific issues.
3. Take Playwright screenshots of each changed page type at 390, 768 and 1440px, light and dark (`npm run test:e2e`; add new page types to `site/tests/e2e/pages.ts`).
4. Run the `ui-reviewer` agent (`.claude/agents/ui-reviewer.md`) on those screenshots. It starts with fresh context, so the same session is not grading its own work. Fix every blocker and major before opening the PR.
5. Attach the screenshots, or a summary of them, to the PR description.

## Git and PRs

- Branches are named `feature/...`.
- Commits are authored only by `kaveenpsnd <155834547+kaveenpsnd@users.noreply.github.com>`. Do not add Claude as an author or co-author, and do not add `Co-Authored-By` lines.
- PR descriptions carry no Claude credit or "Generated with" footer.
- READMEs describe the project without naming the data source. The required ODbL credit lives on the site's own pages.
- One PR at a time, merged in order.

## Skills in this repo

See `.claude/skills/README.md` for where each skill comes from, its version and its licence.
