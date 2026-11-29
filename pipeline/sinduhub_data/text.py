"""Text cleaning, slugify and a small Sinhala-to-Singlish romaniser for slugs."""

import re
import unicodedata

# Invisible characters that carry no meaning in this data. ZWJ (U+200D) and
# ZWNJ (U+200C) are kept on purpose: Sinhala needs ZWJ for yansaya,
# rakaransaya and touching letters.
_STRIP_CHARS = dict.fromkeys(map(ord, "​⁠⁣﻿­"), None)
_SPACE_CHARS = dict.fromkeys(map(ord, "     \t"), " ")


# Old exports often have a stray space around the ZWJ in yansaya/rakaransaya
# (e.g. "ප් ‍රාර්ථනා"), which renders as a broken letter.
_BROKEN_ZWJ = re.compile("\u0dca[ ]*\u200d[ ]*(?=[\u0dba\u0dbb])")


def _fix_zwj(value):
    return _BROKEN_ZWJ.sub("\u0dca\u200d", value)


def clean_line(value):
    """NFC-normalise one line of text, drop invisible junk, collapse spaces."""
    if value is None:
        return ""
    value = unicodedata.normalize("NFC", str(value))
    value = value.translate(_STRIP_CHARS).translate(_SPACE_CHARS)
    value = _fix_zwj(value.replace("\r", " ").replace("\n", " "))
    return re.sub(r" {2,}", " ", value).strip()


def clean_lyrics(value):
    """Clean lyrics while keeping their line and stanza structure."""
    if not value:
        return ""
    value = unicodedata.normalize("NFC", str(value))
    value = value.replace("\r\n", "\n").replace("\r", "\n")
    value = _fix_zwj(value.translate(_STRIP_CHARS).translate(_SPACE_CHARS))
    lines = [re.sub(r" {2,}", " ", line).strip() for line in value.split("\n")]
    text = "\n".join(lines).strip("\n")
    return re.sub(r"\n{3,}", "\n\n", text)


def split_list(value, sep=";"):
    """Split a '; '-joined CSV cell into cleaned, non-empty parts."""
    if not value:
        return []
    return [clean_line(part) for part in str(value).split(sep)]


def nonempty_lines(lyrics):
    return [line for line in lyrics.split("\n") if line.strip()]


# ---------------------------------------------------------------- slugs

def slugify(value, max_len=80):
    """Lowercase, hyphenated ASCII slug. Non-Latin characters are dropped."""
    value = unicodedata.normalize("NFKD", value or "")
    value = value.encode("ascii", "ignore").decode("ascii").lower()
    value = re.sub(r"[^a-z0-9]+", "-", value).strip("-")
    if len(value) > max_len:
        cut = value[:max_len]
        value = cut.rsplit("-", 1)[0] if "-" in cut else cut
    return value


_VOWELS = {
    "අ": "a", "ආ": "a", "ඇ": "a", "ඈ": "a", "ඉ": "i", "ඊ": "ee", "උ": "u",
    "ඌ": "oo", "ඍ": "ru", "ඎ": "ru", "ඏ": "lu", "ඐ": "lu", "එ": "e", "ඒ": "e",
    "ඓ": "ai", "ඔ": "o", "ඕ": "o", "ඖ": "au",
}
_CONSONANTS = {
    "ක": "k", "ඛ": "k", "ග": "g", "ඝ": "g", "ඞ": "ng", "ඟ": "ng", "ච": "ch",
    "ඡ": "ch", "ජ": "j", "ඣ": "j", "ඤ": "gn", "ඥ": "gn", "ඦ": "nj", "ට": "t",
    "ඨ": "t", "ඩ": "d", "ඪ": "d", "ණ": "n", "ඬ": "nd", "ත": "th", "ථ": "th",
    "ද": "d", "ධ": "dh", "න": "n", "ඳ": "nd", "ප": "p", "ඵ": "p", "බ": "b",
    "භ": "bh", "ම": "m", "ඹ": "mb", "ය": "y", "ර": "r", "ල": "l", "ව": "w",
    "ශ": "sh", "ෂ": "sh", "ස": "s", "හ": "h", "ළ": "l", "ෆ": "f",
}
_SIGNS = {
    "ා": "a", "ැ": "a", "ෑ": "a", "ි": "i", "ී": "ee", "ු": "u", "ූ": "oo",
    "ෘ": "ru", "ෲ": "ru", "ෟ": "lu", "ෳ": "lu", "ෙ": "e", "ේ": "e", "ෛ": "ai",
    "ො": "o", "ෝ": "o", "ෞ": "au",
}
_VIRAMA = "්"
_OTHER = {"ං": "ng", "ඃ": "h"}


def romanize_sinhala(text):
    """Rough Singlish romanisation, used only to build a slug when a song or
    artist has no Latin name. It is never shown as the title."""
    out = []
    chars = [c for c in unicodedata.normalize("NFC", text or "") if c not in "‍‌"]
    i = 0
    while i < len(chars):
        ch = chars[i]
        nxt = chars[i + 1] if i + 1 < len(chars) else ""
        if ch in _CONSONANTS:
            out.append(_CONSONANTS[ch])
            if nxt == _VIRAMA:
                i += 1
            elif nxt in _SIGNS:
                out.append(_SIGNS[nxt])
                i += 1
            else:
                out.append("a")
        elif ch in _VOWELS:
            out.append(_VOWELS[ch])
        elif ch in _OTHER:
            out.append(_OTHER[ch])
        elif ch in _SIGNS or ch == _VIRAMA:
            pass
        else:
            out.append(ch)
        i += 1
    return "".join(out)


def slug_base(latin, sinhala=""):
    """Slug from the Latin name; falls back to romanised Sinhala.
    Returns (slug, used_fallback)."""
    base = slugify(latin)
    if len(base) >= 2:
        return base, False
    base = slugify(romanize_sinhala(sinhala or latin))
    return base, True


def first_letter_si(title_si):
    for ch in title_si or "":
        if "අ" <= ch <= "ෆ":
            return ch
    return "#"


def first_letter_en(slug):
    return slug[0].upper() if slug and slug[0].isalpha() else "#"
