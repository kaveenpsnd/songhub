# Song data pipeline

Turns the song CSV export into the structured dataset the Astro site uses.
Python 3.8+, standard library only.

```
python3 pipeline/build_dataset.py --csv data/raw/songs.csv
python3 -m unittest discover -s pipeline/tests
```

The run takes a couple of seconds and writes:

| File | Contents |
|---|---|
| `data/dist/songs.json` | One record per song, sorted by slug |
| `data/dist/artists.json` | Everyone credited as singer, lyricist or composer, for the artist hubs |
| `data/dist/albums.json` | Albums built from the `album` column |
| `data/dist/collections.json` | Collections: category names from the credits (see below) |
| `data/stats.json` | The report's numbers, machine-readable (committed, used by CI) |
| `data/slugs.json` | Slug registry: new slugs are added, existing ones never change |
| `data/quality-report.md` | Counts: total, indexable, noindex, near-duplicates, field coverage |

## CI (GitHub Actions)

`.github/workflows/data-pipeline.yml` runs on every pull request, every push to
`main`, and by hand from the Actions tab.

1. **Tests:** runs everything in `pipeline/tests`.
2. **Rebuild:** if `data/raw/songs.csv` is in the repo, rebuilds the dataset from it.
   A CSV with missing columns fails here.
3. **Checks** (`pipeline/check_dataset.py`), compared with the base branch for a PR or
   the previous commit for a push:
   - any existing song, artist or album slug changed or removed → fail (it would
     break a live URL)
   - song count dropped by more than 5% → fail (likely a broken or partial export)
4. **Artifacts:** the JSON, report, stats and slug file can be downloaded from the run
   for 14 days. The headline counts are shown on the run's summary page.
5. **Keeping files in sync:** on a pull request that changes the CSV, the regenerated
   `data/slugs.json`, `data/stats.json` and `data/quality-report.md` must be committed
   too, or the run fails. On a push to `main` (for example the weekly export), the
   workflow commits them back itself as `github-actions[bot]`.

The raw CSV is gitignored. To let CI check real data, commit it once with
`git add -f data/raw/songs.csv`. Only do this in a private repo, because it publishes
the full lyrics export. If you later protect `main` so that only pull requests can
change it, allow GitHub Actions to push, or the commit-back step will fail.

## Rules

**Credits that are not people.** `data/artist-categories.json` lists names found in
the singer, lyricist or composer columns that are not real artists, matched by
Mathaka artist id or English name (any case):

- `placeholders` (Unknown, Unknown Artist) are dropped, as if the credit were empty.
- `collections` (Stage Drama Songs, Children Songs, Sinhala Hymn, Cartoon Songs,
  Various Artists) leave the credits and become `collections` on the song, each with
  its own page. A song whose only "singer" is a collection is still indexable.

Add a name to the file when a new one turns up; the quality report counts both.

**Nothing is dropped.** Every song in the CSV is kept with all of its data. A
repeated song id keeps the most recently updated row.

**Empty fields are left out of the record.** A song with no singer has no `singers`
key, with no composer no `composer` key, and so on. The page shows a tag only when
its key exists. Nothing is filled with placeholder text.

**Cleaning.** Text is NFC-normalised, with stray spaces and invisible characters
removed (ZWJ and ZWNJ are kept because Sinhala needs them). A space wrongly sitting
next to the ZWJ in yansaya and rakaransaya (`ප් ‍රා`) is repaired. Lyrics keep
their line breaks and blank lines between stanzas.

**Singers.** `singers`, `singers_si` and `singer_ids` are split on `;` and paired up
in order.

**YouTube.** The 11-character video id is pulled out of `youtube_link` or
`youtube_url`, unwrapping Facebook, Google and Outlook redirect links. A link with no
usable video (a Google search page, another site, `-`) is kept as
`youtube_link_raw` and does not count as a video.

**Images.** The optional `image` column holds a song's image. Images live in one
folder on the VPS, served at `https://sinduhub.com/img/songs/`, and are best named
after the song's slug (`epa-numba-sanda-wenna.webp`). The cell can be a bare file
name, a site path (`/img/songs/x.webp`) or a full URL. The record always gets an
absolute `image.url`. Bare names are joined to `--image-base-url` (default
`https://sinduhub.com/img/songs/`). Optional `image_width` and `image_height`
columns are passed through as `image.width` and `image.height` when both are
positive whole numbers. A value that isn't an image (wrong extension, spaces, `..`,
no file path) gives no `image` key, is kept as `image_raw`, and is listed in the
report. The pipeline doesn't check that the file exists on the VPS. That belongs in
the deploy pipeline. Exports without the column work as before.

**Slugs** (`/songs/{slug}/`) are lowercase and hyphenated, made from `name`. Where
`name` mixes Sinhala and Latin text, only the Latin part is used. Where it has no
Latin text at all, a rough Singlish romanisation of `name_si` is used. When two songs
share a title, the stronger song gets the plain slug and the other gets the first
singer's slug appended, then `-2`, `-3`. Every slug is stored in `data/slugs.json`
under its source song id and reused on every later run, so a title edit or a rerun never
changes a live URL. Artists and albums work the same way.

**Index labels** follow "Completeness floor, in exact fields" in the architecture
plan. `index: true` needs `name`, `name_si`, at least one singer with an id, lyrics
of at least 4 non-empty lines and 150 characters, a status that is empty or
`published`, and not being a near-duplicate. Otherwise `index: false`, with the
reasons in `noindex_reasons`. The page always exists. The label only drives the
robots tag, sitemaps and related-song links. `status` is empty throughout the
current export, so an empty status counts as published.

**Completeness score** (pilot ordering): valid YouTube +2, lyricist +2, composer +2,
album +1, 8+ lyric lines +1. "Our notes +3" is added once the enrichment files exist.

**Near-duplicates.** Lyrics are reduced to letters, cut into 5-character shingles
and compared with Jaccard similarity (threshold 0.8, set with `--threshold`). Only
songs that share a singer, a title slug or an opening line are compared. In each
cluster the strongest song (indexable first, then score, then lyrics length) is kept
indexable and lists the others in `duplicates`. The others get `duplicate_of`,
`duplicate_similarity` and the `near_duplicate` noindex reason. The pairs are listed
in the report for review.

**Hubs.** Artists come from singer, writer and composer ids, which share one id space
in the source data. Each artist has its roles, song ids per role (best songs first), counts,
top collaborators, albums, and `hub_indexable` (2+ indexable songs). Albums have no
id in the export, so the slug of the album name is used, and `has_page` is true at
3+ songs.

**Related songs.** Each song gets up to 8 related songs, scored by shared singer (3),
shared lyricist or composer (2) and same album (1), and taken only from indexable
songs other than its own duplicates. A song with fewer real relationships gets
fewer links. None are padded with random songs.

## Song record

```json
{
  "id": "a18a4866-...",
  "slug": "epa-numba-sanda-wenna",
  "title_si": "එපා නුඹ සද වෙන්න",
  "title_en": "Epa Numba Sanda Wenna",
  "first_letter_si": "එ",
  "first_letter_en": "E",
  "singers": [{"id": "3320", "name": "Nuwandhika Senarathne", "name_si": "නුවන්දිකා සේනාරත්න", "slug": "nuwandhika-senarathne"}],
  "lyricist": {"id": "826", "name": "Aruna Gunawardana", "name_si": "අරුණ ගුණවර්ධන", "slug": "aruna-gunawardana"},
  "composer": {"id": "3682", "name": "Rajika Karunadasa", "name_si": "රජිකා කරුණාදාස", "slug": "rajika-karunadasa"},
  "album": {"slug": "...", "name": "..."},
  "youtube": {"id": "6n5G1A2ulto", "url": "https://www.youtube.com/watch?v=6n5G1A2ulto"},
  "image": {"url": "https://sinduhub.com/img/songs/epa-numba-sanda-wenna.webp", "width": 1080, "height": 1350},
  "artist_names": "Nuwandhika Senarathne",
  "artist_names_si": "නුවන්දිකා සේනාරත්න",
  "lyrics": "line 1\nline 2\n\nline 3 ...",
  "lyrics_line_count": 12,
  "updated_at": "2026-05-31T18:30:00.000Z",
  "index": true,
  "completeness_score": 7,
  "related_song_ids": ["..."]
}
```

These keys appear only when they apply: `src_id`, `singers`, `lyricist`, `composer`,
`album`, `youtube`, `youtube_link_raw`, `image` (and its `width`/`height`), `image_raw`, `status`, `noindex_reasons`, `duplicate_of`,
`duplicate_similarity`, `duplicates`, `related_song_ids`. `singer_count` is not
stored because it equals the length of `singers`.

Not in this version: Singlish transliteration of lyrics, the manual artist-alias
file and the enrichment files (notes, year, genre). All three are separate work in
the plan.
