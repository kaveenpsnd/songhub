# songhub

Source for **SinduHub** (sinduhub.com), a Sinhala song lyrics site.

| Folder | What it is |
|---|---|
| `site/` | The Astro website (see `site/README.md`) |
| `pipeline/` | Turns the song CSV export into the site's dataset (see `pipeline/README.md`) |
| `data/slugs.json` | Every URL slug ever assigned. Committed, never regenerated |
| `data/quality-report.md` | Data-quality report from the last pipeline run |
| `data/raw/` | The source CSV goes here (not committed) |
| `data/dist/` | Generated JSON the Astro site reads (not committed) |
| `DESIGN.md` | The site's design contract: colours, type, spacing, components |
| `CLAUDE.md` | Working rules for Claude Code sessions in this repo |
| `.claude/` | Design review skills and the `ui-reviewer` agent (see `.claude/skills/README.md`) |
