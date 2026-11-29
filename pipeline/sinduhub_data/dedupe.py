"""Near-duplicate detection on lyrics.

Lyrics are reduced to letters only, cut into 5-character shingles and
compared with Jaccard similarity. Only likely pairs are compared: songs that
share a singer, share a title slug, or open with the same lyric line. That
keeps it fast on the full 10,500-song export.
"""

import re
import unicodedata
from collections import defaultdict
from itertools import combinations

from .text import nonempty_lines, slugify

SHINGLE = 5
DEFAULT_THRESHOLD = 0.8


def normalise_for_compare(text):
    text = unicodedata.normalize("NFC", text or "").casefold()
    # Keep Sinhala letters/marks and Latin letters/digits; drop the rest
    # (spaces, punctuation, //, ..., ZWJ) so formatting doesn't matter.
    return re.sub(r"[^0-9a-z඀-෿]", "", text.replace("‍", ""))


def shingles(text):
    norm = normalise_for_compare(text)
    if len(norm) <= SHINGLE:
        return {norm} if norm else set()
    return {norm[i:i + SHINGLE] for i in range(len(norm) - SHINGLE + 1)}


def jaccard(a, b):
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def candidate_pairs(songs):
    groups = defaultdict(set)
    for idx, song in enumerate(songs):
        for singer in song.get("singers", []):
            if singer.get("id"):
                groups["s:" + singer["id"]].add(idx)
        title = slugify(song.get("title_en", ""))
        if title:
            groups["t:" + title].add(idx)
        lines = nonempty_lines(song.get("lyrics", ""))
        if lines:
            first = normalise_for_compare(lines[0])
            if len(first) >= 10:
                groups["l:" + first].add(idx)
    pairs = set()
    for members in groups.values():
        if len(members) > 1:
            pairs.update(combinations(sorted(members), 2))
    return pairs


def find_duplicates(songs, strength, threshold=DEFAULT_THRESHOLD):
    """Return (pairs, clusters).

    pairs: list of (i, j, similarity) at or above threshold.
    clusters: list of index lists; the first index is the strongest song
    (highest `strength(song)`), the rest are its near-duplicates."""
    cache = {}

    def sh(i):
        if i not in cache:
            cache[i] = shingles(songs[i].get("lyrics", ""))
        return cache[i]

    parent = list(range(len(songs)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    found = []
    for i, j in sorted(candidate_pairs(songs)):
        sim = jaccard(sh(i), sh(j))
        if sim >= threshold:
            found.append((i, j, round(sim, 3)))
            parent[find(i)] = find(j)

    members = defaultdict(list)
    for i, j, _ in found:
        for x in (i, j):
            members[find(x)].append(x)
    clusters = []
    for group in members.values():
        group = sorted(set(group), key=lambda x: strength(songs[x]), reverse=True)
        clusters.append(group)
    clusters.sort(key=lambda g: songs[g[0]]["id"])
    return found, clusters
