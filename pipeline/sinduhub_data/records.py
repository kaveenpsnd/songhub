"""Read the Mathaka CSV and turn each row into a cleaned song record."""

import csv
from itertools import zip_longest

from .images import DEFAULT_IMAGE_BASE, song_image
from .text import clean_line, clean_lyrics, split_list
from .youtube import video_id, watch_url

EXPECTED_COLUMNS = [
    "id", "src_id", "name", "name_si", "album", "artist_names", "artist_names_si",
    "singers", "singers_si", "singer_ids", "singer_count", "composer_id",
    "composer_name", "composer_name_si", "writer_id", "writer_name",
    "writer_name_si", "youtube_link", "youtube_url", "status", "updated_at", "lyrics",
]


def read_csv(path):
    # utf-8-sig strips the BOM the exporter writes for Excel.
    with open(path, encoding="utf-8-sig", newline="") as fh:
        reader = csv.DictReader(fh)
        missing = [c for c in EXPECTED_COLUMNS if c not in (reader.fieldnames or [])]
        if missing:
            raise ValueError(f"CSV is missing columns: {', '.join(missing)}")
        return list(reader)


def _person(pid, name, name_si):
    person = {"id": clean_line(pid), "name": clean_line(name), "name_si": clean_line(name_si)}
    return person if any(person.values()) else None


def _singers(row):
    names = split_list(row.get("singers"))
    names_si = split_list(row.get("singers_si"))
    ids = split_list(row.get("singer_ids"))
    singers = []
    for sid, name, name_si in zip_longest(ids, names, names_si, fillvalue=""):
        person = _person(sid, name, name_si)
        if person:
            singers.append(person)
    return singers


def to_song(row, image_base=DEFAULT_IMAGE_BASE):
    """Clean one CSV row. Empty values stay empty here and are dropped from
    the output by `compact`, so no field is ever filled with placeholder text."""
    raw_links = [clean_line(row.get("youtube_link")), clean_line(row.get("youtube_url"))]
    vid = next((v for v in map(video_id, raw_links) if v), None)
    raw_link = next((link for link in raw_links if link), "")
    # Optional columns: older exports have no image columns at all.
    image, image_raw = song_image(clean_line(row.get("image")), row.get("image_width"),
                                  row.get("image_height"), image_base)
    return {
        "id": clean_line(row.get("id")),
        "src_id": clean_line(row.get("src_id")),
        "title_si": clean_line(row.get("name_si")),
        "title_en": clean_line(row.get("name")),
        "singers": _singers(row),
        "lyricist": _person(row.get("writer_id"), row.get("writer_name"), row.get("writer_name_si")),
        "composer": _person(row.get("composer_id"), row.get("composer_name"), row.get("composer_name_si")),
        "album_name": clean_line(row.get("album")),
        "youtube": {"id": vid, "url": watch_url(vid)} if vid else None,
        # Kept so no source data is lost when the link is not a usable video.
        "youtube_link_raw": raw_link if (raw_link and not vid) else "",
        "image": image,
        "image_raw": image_raw,
        "artist_names": clean_line(row.get("artist_names")),
        "artist_names_si": clean_line(row.get("artist_names_si")),
        "lyrics": clean_lyrics(row.get("lyrics")),
        "status": clean_line(row.get("status")),
        "updated_at": clean_line(row.get("updated_at")),
    }


def compact(value):
    """Recursively drop None, empty strings, empty lists and empty dicts."""
    if isinstance(value, dict):
        out = {}
        for key, item in value.items():
            item = compact(item)
            if item is None or item == "" or item == [] or item == {}:
                continue
            out[key] = item
        return out
    if isinstance(value, list):
        items = [compact(item) for item in value]
        return [i for i in items if not (i is None or i == "" or i == [] or i == {})]
    return value
