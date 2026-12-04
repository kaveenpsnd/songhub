"""Completeness score and index/noindex labels.

These are labels only: every song keeps its page and all of its data. The
site uses `index` to decide the robots meta tag, sitemaps and related links.
Rules follow "Completeness floor, in exact fields" in the architecture plan.
"""

from .text import nonempty_lines

MIN_LINES = 4
MIN_CHARS = 150
NO_PAGE_CHARS = 40  # the plan's original "no page" bar, reported only

REASONS = {
    "missing_name": "No English/Singlish title (name)",
    "missing_name_si": "No Sinhala title (name_si)",
    "missing_singers": "No singers, or no singer_ids to link them",
    "lyrics_thin": f"Lyrics under {MIN_LINES} non-empty lines or {MIN_CHARS} characters",
    "status_not_published": "Mathaka status is set and is not 'published'",
    "near_duplicate": "Near-duplicate of a stronger song",
}


def lyrics_stats(lyrics):
    return {"lines": len(nonempty_lines(lyrics)), "chars": len(lyrics.strip())}


def completeness_score(song):
    """Pilot ordering points from the plan. 'Our notes +3' is added once the
    enrichment files exist."""
    score = 0
    if song.get("youtube"):
        score += 2
    if song.get("lyricist") and song["lyricist"].get("name"):
        score += 2
    if song.get("composer") and song["composer"].get("name"):
        score += 2
    if song.get("album_name"):
        score += 1
    if lyrics_stats(song.get("lyrics", ""))["lines"] >= 8:
        score += 1
    return score


def base_reasons(song):
    """All noindex reasons except near-duplicate (that needs the whole set)."""
    reasons = []
    if not song.get("title_en"):
        reasons.append("missing_name")
    if not song.get("title_si"):
        reasons.append("missing_name_si")
    # A song in a collection (e.g. Stage Drama Songs) has no named singer by nature.
    if not any(s.get("id") for s in song.get("singers", [])) and not song.get("collections"):
        reasons.append("missing_singers")
    stats = lyrics_stats(song.get("lyrics", ""))
    if stats["lines"] < MIN_LINES or stats["chars"] < MIN_CHARS:
        reasons.append("lyrics_thin")
    status = (song.get("status") or "").lower()
    if status and status != "published":
        reasons.append("status_not_published")
    return reasons
