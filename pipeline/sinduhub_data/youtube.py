"""Turn the messy youtube_link / youtube_url cells into a plain video id."""

import re
from urllib.parse import parse_qs, unquote, urlparse

_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
_YT_HOSTS = ("youtube.com", "youtu.be", "youtube-nocookie.com")
# Redirect wrappers seen in the export: Facebook (u=), Outlook safelinks
# (url=), Google (url= / q=).
_WRAPPER_PARAMS = ("u", "url", "q")


def _is_yt_host(host):
    host = (host or "").lower()
    return any(host == h or host.endswith("." + h) for h in _YT_HOSTS)


def _unwrap(url, depth=0):
    """Follow redirect wrappers to the URL they point at."""
    if depth > 3:
        return url
    parsed = urlparse(url)
    if _is_yt_host(parsed.netloc):
        return url
    params = parse_qs(parsed.query)
    for key in _WRAPPER_PARAMS:
        for candidate in params.get(key, []):
            candidate = unquote(candidate)
            if candidate.startswith("http"):
                return _unwrap(candidate, depth + 1)
    return url


def video_id(url):
    """Return the 11-character YouTube id, or None if the link has none."""
    if not url or not url.strip().lower().startswith("http"):
        return None
    parsed = urlparse(_unwrap(url.strip()))
    if not _is_yt_host(parsed.netloc):
        return None
    host = parsed.netloc.lower()
    path = parsed.path.strip("/")
    candidate = None
    if host.endswith("youtu.be"):
        candidate = path.split("/")[0]
    else:
        params = parse_qs(parsed.query)
        if "v" in params:
            candidate = params["v"][0]
        else:
            parts = path.split("/")
            if len(parts) >= 2 and parts[0] in ("embed", "shorts", "v", "live"):
                candidate = parts[1]
    if candidate and _ID.match(candidate):
        return candidate
    return None


def watch_url(vid):
    return f"https://www.youtube.com/watch?v={vid}"
