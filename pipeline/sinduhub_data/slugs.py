"""Stable slugs. Once a slug is written to the slug file it never changes,
so a rebuild can't break a live URL."""

import json
import os

from .text import slug_base


class SlugRegistry:
    KINDS = ("songs", "artists", "albums", "collections")

    def __init__(self, data=None):
        data = data or {}
        self.maps = {kind: dict(data.get(kind, {})) for kind in self.KINDS}
        self.taken = {kind: set(self.maps[kind].values()) for kind in self.KINDS}
        self.stats = {"new": 0, "kept": 0, "fallback": 0, "collisions": 0}

    @classmethod
    def load(cls, path):
        if path and os.path.exists(path):
            with open(path, encoding="utf-8") as fh:
                return cls(json.load(fh))
        return cls()

    def save(self, path):
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        payload = {"version": 1}
        payload.update({k: dict(sorted(v.items())) for k, v in self.maps.items()})
        with open(path, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=1)
            fh.write("\n")

    def get(self, kind, key):
        return self.maps[kind].get(key)

    def assign(self, kind, key, latin, sinhala="", alternates=(), default="item"):
        """Return the slug for `key`, creating it if new.

        Tries the base slug, then base + each alternate (e.g. singer slug),
        then base + -2, -3 ..."""
        existing = self.maps[kind].get(key)
        if existing:
            self.stats["kept"] += 1
            return existing
        base, fallback = slug_base(latin, sinhala)
        if fallback:
            self.stats["fallback"] += 1
        base = base or default
        candidates = [base] + [f"{base}-{alt}" for alt in alternates if alt]
        slug = next((c for c in candidates if c not in self.taken[kind]), None)
        if slug is None:
            n = 2
            while f"{candidates[-1]}-{n}" in self.taken[kind]:
                n += 1
            slug = f"{candidates[-1]}-{n}"
        if slug != base:
            self.stats["collisions"] += 1
        self.maps[kind][key] = slug
        self.taken[kind].add(slug)
        self.stats["new"] += 1
        return slug
