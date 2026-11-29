import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sinduhub_data.build import build  # noqa: E402
from sinduhub_data.images import image_url, song_image  # noqa: E402
from sinduhub_data.slugs import SlugRegistry  # noqa: E402
from test_pipeline import row  # noqa: E402

BASE = "https://sinduhub.com/img/songs/"


class ImageUrlTests(unittest.TestCase):
    def test_bare_file_name(self):
        self.assertEqual(image_url("epa-numba.webp", BASE), BASE + "epa-numba.webp")
        self.assertEqual(image_url("a/b.JPG", BASE), BASE + "a/b.JPG")

    def test_site_path(self):
        self.assertEqual(image_url("/img/songs/x.webp", BASE), "https://sinduhub.com/img/songs/x.webp")

    def test_full_url(self):
        url = "https://cdn.example.com/x.png?v=2"
        self.assertEqual(image_url(url, BASE), url)

    def test_custom_base(self):
        self.assertEqual(image_url("x.webp", "https://dev.sinduhub.com/img/songs"),
                         "https://dev.sinduhub.com/img/songs/x.webp")

    def test_unusable(self):
        for bad in ("", "-", "x.pdf", "my song.webp", "../x.webp", "C:\\img\\x.webp",
                    "https://example.com/page", "data:image/png;base64,xx", "ftp://h/x.png"):
            self.assertIsNone(image_url(bad, BASE), bad)


class SongImageTests(unittest.TestCase):
    def test_dimensions_only_when_both_valid(self):
        self.assertEqual(song_image("x.webp", "1080", "1350", BASE),
                         ({"url": BASE + "x.webp", "width": 1080, "height": 1350}, ""))
        self.assertEqual(song_image("x.webp", "1080", "", BASE), ({"url": BASE + "x.webp"}, ""))
        self.assertEqual(song_image("x.webp", "abc", "-5", BASE), ({"url": BASE + "x.webp"}, ""))

    def test_empty_and_bad(self):
        self.assertEqual(song_image("", "", "", BASE), (None, ""))
        self.assertEqual(song_image("not an image", "", "", BASE), (None, "not an image"))


class BuildImageTests(unittest.TestCase):
    def test_records(self):
        rows = [row(id="a1"), row(id="a2", name="Two", image="two.webp", image_width="800",
                                   image_height="800"), row(id="a3", name="Three", image="oops.txt")]
        songs = {s["id"]: s for s in build(rows, SlugRegistry())["songs"]}
        self.assertNotIn("image", songs["a1"])         # no column value -> no key
        self.assertNotIn("image_raw", songs["a1"])
        self.assertEqual(songs["a2"]["image"], {"url": BASE + "two.webp", "width": 800, "height": 800})
        self.assertNotIn("image", songs["a3"])
        self.assertEqual(songs["a3"]["image_raw"], "oops.txt")

    def test_image_does_not_change_index_or_score(self):
        plain = build([row(id="a1")], SlugRegistry())["songs"][0]
        with_img = build([row(id="a1", image="x.webp")], SlugRegistry())["songs"][0]
        self.assertEqual(plain["index"], with_img["index"])
        self.assertEqual(plain["completeness_score"], with_img["completeness_score"])


if __name__ == "__main__":
    unittest.main()
