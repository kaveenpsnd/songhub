"""Artist and album indexes for hub pages, plus related-song links."""

from collections import Counter, defaultdict

ROLE_KEYS = (("singers", "singer"), ("lyricist", "lyricist"), ("composer", "composer"))
ARTIST_HUB_MIN_INDEXABLE = 2   # plan: artist page indexed with 2+ indexable songs
ALBUM_PAGE_MIN_SONGS = 3       # plan: album page only if 3+ songs share it
RELATED_MAX = 8


def song_people(song):
    """Yield (role, person) for every credited person with an id."""
    for key, role in ROLE_KEYS:
        value = song.get(key)
        people = value if isinstance(value, list) else [value] if value else []
        for person in people:
            if person and person.get("id"):
                yield role, person


def collection_key(person):
    """Collections are keyed by Mathaka artist id, or by name when there is none."""
    return person.get("id") or "name:" + " ".join((person.get("name") or "").casefold().split())


def album_key(name):
    return " ".join(name.casefold().split())


def build_artists(songs, song_order):
    """songs: final song dicts (with slug, index, completeness_score).
    song_order: key function used to order each artist's song list."""
    artists = {}
    by_role = defaultdict(lambda: defaultdict(set))
    collaborators = defaultdict(Counter)
    albums = defaultdict(set)
    for song in songs:
        people_ids = set()
        for role, person in song_people(song):
            pid = person["id"]
            people_ids.add(pid)
            entry = artists.setdefault(pid, {"id": pid, "name": "", "name_si": ""})
            entry["name"] = entry["name"] or person.get("name", "")
            entry["name_si"] = entry["name_si"] or person.get("name_si", "")
            by_role[pid][role].add(song["id"])
            if song.get("album"):
                albums[pid].add(song["album"]["slug"])
        for pid in people_ids:
            for other in people_ids - {pid}:
                collaborators[pid][other] += 1

    songs_by_id = {s["id"]: s for s in songs}
    for pid, entry in artists.items():
        roles = by_role[pid]
        all_ids = set().union(*roles.values())
        ordered = lambda ids: [s["id"] for s in sorted((songs_by_id[i] for i in ids), key=song_order)]
        entry["roles"] = [r for _, r in ROLE_KEYS if r in roles]
        entry["song_ids"] = {r: ordered(roles[r]) for _, r in ROLE_KEYS if r in roles}
        entry["song_count"] = len(all_ids)
        entry["indexable_song_count"] = sum(1 for i in all_ids if songs_by_id[i]["index"])
        entry["hub_indexable"] = entry["indexable_song_count"] >= ARTIST_HUB_MIN_INDEXABLE
        entry["top_collaborators"] = [
            {"id": other, "song_count": n}
            for other, n in sorted(collaborators[pid].items(), key=lambda kv: (-kv[1], kv[0]))[:5]
        ]
        entry["album_slugs"] = sorted(albums[pid])
    return artists


def build_albums(songs, song_order):
    albums = {}
    for song in songs:
        album = song.get("album")
        if not album:
            continue
        entry = albums.setdefault(album["slug"], {
            "slug": album["slug"], "name": album["name"], "song_ids": [], "artist_ids": [],
        })
        entry["song_ids"].append(song)
        for singer in song.get("singers", []):
            if singer.get("id") and singer["id"] not in entry["artist_ids"]:
                entry["artist_ids"].append(singer["id"])
    for entry in albums.values():
        ordered = sorted(entry["song_ids"], key=song_order)
        entry["song_ids"] = [s["id"] for s in ordered]
        entry["song_count"] = len(ordered)
        entry["indexable_song_count"] = sum(1 for s in ordered if s["index"])
        entry["has_page"] = entry["song_count"] >= ALBUM_PAGE_MIN_SONGS
    return albums


def build_collections(songs, song_order):
    """Song collections (Stage Drama Songs, Children Songs ...). Every one gets a page."""
    collections = {}
    for song in songs:
        for c in song.get("collections", []):
            entry = collections.setdefault(c["slug"], {
                "slug": c["slug"], "name": c.get("name", ""), "name_si": c.get("name_si", ""),
                "song_ids": [],
            })
            entry["song_ids"].append(song)
    for entry in collections.values():
        ordered = sorted(entry["song_ids"], key=song_order)
        entry["song_ids"] = [s["id"] for s in ordered]
        entry["song_count"] = len(ordered)
        entry["indexable_song_count"] = sum(1 for s in ordered if s["index"])
    return collections


def build_related(songs):
    """3-8 related songs per song by real relationships only: shared singer
    (3 points each), shared lyricist or composer (2), same album or collection (1).
    Only indexable songs are linked, never the song's own duplicates."""
    singer_idx, maker_idx, album_idx = defaultdict(set), defaultdict(set), defaultdict(set)
    collection_idx = defaultdict(set)
    for i, song in enumerate(songs):
        if not song["index"]:
            continue
        for role, person in song_people(song):
            (singer_idx if role == "singer" else maker_idx)[person["id"]].add(i)
        if song.get("album"):
            album_idx[song["album"]["slug"]].add(i)
        for c in song.get("collections", []):
            collection_idx[c["slug"]].add(i)

    for i, song in enumerate(songs):
        points = Counter()
        for role, person in song_people(song):
            idx, weight = (singer_idx, 3) if role == "singer" else (maker_idx, 2)
            for j in idx.get(person["id"], ()):
                points[j] += weight
        if song.get("album"):
            for j in album_idx.get(song["album"]["slug"], ()):
                points[j] += 1
        for c in song.get("collections", []):
            for j in collection_idx.get(c["slug"], ()):
                points[j] += 1
        cluster = {song["id"], song.get("duplicate_of")} | set(song.get("duplicates", []))
        ranked = sorted(
            (j for j in points if songs[j]["id"] not in cluster),
            key=lambda j: (-points[j], -songs[j]["completeness_score"], songs[j]["id"]),
        )
        song["related_song_ids"] = [songs[j]["id"] for j in ranked[:RELATED_MAX]]
