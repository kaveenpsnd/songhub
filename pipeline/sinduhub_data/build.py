"""Turn the Mathaka CSV into the site's dataset."""

import json
import os
from collections import Counter

from . import dedupe, hubs, quality
from .categories import Categories
from .images import DEFAULT_IMAGE_BASE
from .records import compact, read_csv, to_song
from .slugs import SlugRegistry
from .text import first_letter_en, first_letter_si, slug_base

SONG_KEY_ORDER = [
    "id", "src_id", "slug", "title_si", "title_en", "first_letter_si", "first_letter_en",
    "singers", "lyricist", "composer", "collections", "album", "youtube", "youtube_link_raw",
    "image", "image_raw",
    "artist_names", "artist_names_si", "lyrics", "lyrics_line_count", "status", "updated_at",
    "index", "noindex_reasons", "completeness_score", "duplicate_of", "duplicate_similarity",
    "duplicates", "related_song_ids",
]


def _dedupe_rows(rows):
    """Keep one row per Mathaka id (the most recently updated)."""
    best = {}
    for row in rows:
        key = (row.get("id") or "").strip()
        if not key:
            continue
        if key not in best or (row.get("updated_at") or "") >= (best[key].get("updated_at") or ""):
            best[key] = row
    return list(best.values()), len(rows) - len(best)


def build(rows, slugs, threshold=dedupe.DEFAULT_THRESHOLD, image_base=DEFAULT_IMAGE_BASE,
          categories=None):
    categories = categories or Categories()
    rows, dropped_repeats = _dedupe_rows(rows)
    songs = [to_song(r, image_base) for r in rows]
    songs.sort(key=lambda s: s["id"])
    placeholders_dropped = sum(categories.split(song) for song in songs)

    for song in songs:
        song["completeness_score"] = quality.completeness_score(song)
        song["noindex_reasons"] = quality.base_reasons(song)
        song["lyrics_line_count"] = quality.lyrics_stats(song["lyrics"])["lines"]

    # Near-duplicates: the strongest song in each cluster stays canonical.
    def strength(s):
        return (not s["noindex_reasons"], s["completeness_score"], len(s["lyrics"]), s["id"])

    pairs, clusters = dedupe.find_duplicates(songs, strength, threshold)
    best_sim = {}
    for i, j, sim in pairs:
        for x in (i, j):
            best_sim[x] = max(best_sim.get(x, 0), sim)
    for cluster in clusters:
        head = songs[cluster[0]]
        head["duplicates"] = [songs[x]["id"] for x in cluster[1:]]
        for x in cluster[1:]:
            songs[x]["duplicate_of"] = head["id"]
            songs[x]["duplicate_similarity"] = best_sim.get(x)
            songs[x]["noindex_reasons"].append("near_duplicate")

    for song in songs:
        song["index"] = not song["noindex_reasons"]

    # Slugs: people and albums first, then songs (strongest songs get the
    # plain title slug when two share a title).
    people = {}
    for song in songs:
        for _, person in hubs.song_people(song):
            people.setdefault(person["id"], person)
    for pid in sorted(people, key=lambda p: (len(p), p)):
        p = people[pid]
        slugs.assign("artists", pid, p.get("name", ""), p.get("name_si", ""), default="artist")
    collection_people = {}
    for song in songs:
        for c in song["collections"]:
            collection_people.setdefault(hubs.collection_key(c), c)
    for key in sorted(collection_people):
        c = collection_people[key]
        slugs.assign("collections", key, c.get("name", ""), c.get("name_si", ""),
                     default="collection")
    album_names = {}
    for song in songs:
        if song["album_name"]:
            album_names.setdefault(hubs.album_key(song["album_name"]), song["album_name"])
    for key in sorted(album_names):
        slugs.assign("albums", key, album_names[key], default="album")
    for song in sorted(songs, key=lambda s: (not s["index"], -s["completeness_score"], s["id"])):
        first_singer = next((s for s in song["singers"] if s.get("id")), None)
        alternates = [slugs.get("artists", first_singer["id"])] if first_singer else []
        song["slug"] = slugs.assign("songs", song["id"], song["title_en"], song["title_si"],
                                    alternates=alternates, default="song")

    for song in songs:
        for _, person in hubs.song_people(song):
            person["slug"] = slugs.get("artists", person["id"])
        song["collections"] = [
            {"slug": slugs.get("collections", hubs.collection_key(c)),
             "name": c.get("name", ""), "name_si": c.get("name_si", "")}
            for c in song["collections"]
        ]
        if song["album_name"]:
            key = hubs.album_key(song["album_name"])
            song["album"] = {"slug": slugs.get("albums", key), "name": album_names[key]}
        song["first_letter_si"] = first_letter_si(song["title_si"])
        song["first_letter_en"] = first_letter_en(song["slug"])

    hubs.build_related(songs)

    def song_order(s):
        return (not s["index"], -s["completeness_score"], s["title_si"] or s["title_en"], s["id"])

    artists = hubs.build_artists(songs, song_order)
    for pid, artist in artists.items():
        artist["slug"] = slugs.get("artists", pid)
    albums = hubs.build_albums(songs, song_order)
    collections = hubs.build_collections(songs, song_order)

    out_songs = []
    for song in sorted(songs, key=lambda s: s["slug"]):
        # compact keeps False and 0, so index and score are always present.
        out_songs.append(compact({k: song.get(k) for k in SONG_KEY_ORDER}))

    artist_keys = ["id", "slug", "name", "name_si", "roles", "song_ids", "song_count",
                   "indexable_song_count", "hub_indexable", "top_collaborators", "album_slugs"]
    out_artists = []
    for a in sorted(artists.values(), key=lambda a: a["slug"]):
        out_artists.append(compact({k: a.get(k) for k in artist_keys}))
    out_albums = []
    for a in sorted(albums.values(), key=lambda a: a["slug"]):
        out_albums.append(compact(dict(a)))

    out_collections = [compact(dict(c)) for c in sorted(collections.values(), key=lambda c: c["slug"])]

    return {
        "songs": out_songs,
        "artists": out_artists,
        "albums": out_albums,
        "collections": out_collections,
        "placeholders_dropped": placeholders_dropped,
        "pairs": [(songs[i]["id"], songs[j]["id"], sim) for i, j, sim in pairs],
        "clusters": [[songs[x]["id"] for x in c] for c in clusters],
        "input_rows": len(rows) + dropped_repeats,
        "repeated_ids": dropped_repeats,
        # Computed from the data, not from this run, so the report is the
        # same on every rerun of the same CSV.
        "slug_stats": _slug_stats(songs, slugs),
    }


def _slug_stats(songs, slugs):
    fallback = suffixed = 0
    for song in songs:
        base, used_fallback = slug_base(song["title_en"], song["title_si"])
        fallback += used_fallback
        suffixed += song["slug"] != base
    return {
        "registry_songs": len(slugs.maps["songs"]),
        "registry_artists": len(slugs.maps["artists"]),
        "registry_albums": len(slugs.maps["albums"]),
        "registry_collections": len(slugs.maps["collections"]),
        "romanised_fallback": fallback,
        "suffixed": suffixed,
    }


def write_json(path, data):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
        fh.write("\n")


def run(csv_path, out_dir, slug_path, report_path, stats_path,
        threshold=dedupe.DEFAULT_THRESHOLD, image_base=DEFAULT_IMAGE_BASE, categories_path=None):
    from .report import render_report

    rows = read_csv(csv_path)
    slugs = SlugRegistry.load(slug_path)
    result = build(rows, slugs, threshold, image_base, Categories.load(categories_path))
    slugs.save(slug_path)
    write_json(os.path.join(out_dir, "songs.json"), result["songs"])
    write_json(os.path.join(out_dir, "artists.json"), result["artists"])
    write_json(os.path.join(out_dir, "albums.json"), result["albums"])
    write_json(os.path.join(out_dir, "collections.json"), result["collections"])
    report_md, stats = render_report(result, threshold)
    write_json(stats_path, stats)
    os.makedirs(os.path.dirname(os.path.abspath(report_path)), exist_ok=True)
    with open(report_path, "w", encoding="utf-8") as fh:
        fh.write(report_md)
    return stats
