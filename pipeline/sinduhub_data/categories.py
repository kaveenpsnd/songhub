"""Credits that are not people: placeholders ("Unknown") and categories
("Stage Drama Songs"). Listed in data/artist-categories.json."""

import json
import os


class Categories:
    def __init__(self, data=None):
        data = data or {}
        self._placeholders = self._index(data.get("placeholders", []))
        self._collections = self._index(data.get("collections", []))

    @staticmethod
    def _index(entries):
        ids = {str(e["id"]).strip() for e in entries if e.get("id")}
        names = {e["name"].strip().casefold() for e in entries if e.get("name")}
        return ids, names

    @classmethod
    def load(cls, path):
        if path and os.path.exists(path):
            with open(path, encoding="utf-8") as fh:
                return cls(json.load(fh))
        return cls()

    @staticmethod
    def _matches(index, person):
        ids, names = index
        return (person.get("id") or "") in ids or any(
            (person.get(k) or "").casefold() in names for k in ("name", "name_si") if person.get(k)
        )

    def is_placeholder(self, person):
        return bool(person) and self._matches(self._placeholders, person)

    def is_collection(self, person):
        return bool(person) and self._matches(self._collections, person)

    def split(self, song):
        """Move collection credits to song["collections"] and drop placeholders.
        Returns the number of placeholder credits dropped."""
        dropped = 0
        collections = []

        def keep(person):
            nonlocal dropped
            if self.is_placeholder(person):
                dropped += 1
                return False
            if self.is_collection(person):
                if person.get("id") or person.get("name"):
                    collections.append(person)
                return False
            return True

        song["singers"] = [p for p in song.get("singers", []) if keep(p)]
        for key in ("lyricist", "composer"):
            if song.get(key) and not keep(song[key]):
                song[key] = None
        seen = set()
        song["collections"] = []
        for c in collections:
            key = c.get("id") or c.get("name").casefold()
            if key not in seen:
                seen.add(key)
                song["collections"].append(c)
        return dropped
