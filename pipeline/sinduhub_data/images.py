"""Turn the CSV `image` cell into an absolute image URL.

Images live in one folder on the VPS, served at DEFAULT_IMAGE_BASE. The cell
can hold a bare file name (`song.webp`), a site path (`/img/songs/song.webp`)
or a full URL. The output is always an absolute URL so the site never has to
resolve anything.
"""

import re
from urllib.parse import urlparse

DEFAULT_IMAGE_BASE = "https://sinduhub.com/img/songs/"
IMAGE_EXTENSIONS = (".webp", ".avif", ".jpg", ".jpeg", ".png", ".gif")

_FILE = re.compile(r"^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$")


def _has_image_ext(path):
    return path.lower().endswith(IMAGE_EXTENSIONS)


def _safe_path(path):
    return _FILE.match(path) is not None and ".." not in path.split("/")


def _positive_int(value):
    try:
        number = int(str(value).strip())
    except (TypeError, ValueError):
        return None
    return number if number > 0 else None


def image_url(value, base=DEFAULT_IMAGE_BASE):
    """Return the absolute URL for a cell value, or None if it isn't usable."""
    value = (value or "").strip()
    if not value or " " in value:
        return None
    if value.lower().startswith(("http://", "https://")):
        parsed = urlparse(value)
        if parsed.netloc and _has_image_ext(parsed.path):
            return value
        return None
    if value.startswith("/"):
        path = value.lstrip("/")
        if _safe_path(path) and _has_image_ext(path):
            origin = urlparse(base)
            return f"{origin.scheme}://{origin.netloc}/{path}"
        return None
    if _safe_path(value) and _has_image_ext(value):
        return base.rstrip("/") + "/" + value
    return None


def song_image(value, width="", height="", base=DEFAULT_IMAGE_BASE):
    """Return (image, raw). image is {"url", "width"?, "height"?} or None;
    raw keeps a non-empty value that could not be used, so no data is lost."""
    value = (value or "").strip()
    if not value:
        return None, ""
    url = image_url(value, base)
    if not url:
        return None, value
    image = {"url": url}
    w, h = _positive_int(width), _positive_int(height)
    if w and h:
        image["width"] = w
        image["height"] = h
    return image, ""
