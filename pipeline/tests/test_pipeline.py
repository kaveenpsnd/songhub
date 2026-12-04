import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sinduhub_data import dedupe, quality  # noqa: E402
from sinduhub_data.build import build  # noqa: E402
from sinduhub_data.categories import Categories  # noqa: E402
from sinduhub_data.records import EXPECTED_COLUMNS, compact, to_song  # noqa: E402
from sinduhub_data.slugs import SlugRegistry  # noqa: E402
from sinduhub_data.text import clean_lyrics, romanize_sinhala, slug_base, slugify  # noqa: E402
from sinduhub_data.youtube import video_id  # noqa: E402

LYRICS = "\n".join([
    "එපා නුබ සද වෙන්න බැරිය මට ළං වෙන්න",
    "මැටි පහන් සිල වෙන්න හුදු එලිය මට දෙන්න",
    "එපා නුබ සද වෙන්න මගේ හිත රිදවන්න",
    "ආදරේ මට දෙන්න සෙනෙහසින් බැඳ තබන්න",
    "රෑ අහසේ තරු වගේ දිලිසෙන්න ඔබ එන්න",
])
OTHER_LYRICS = "\n".join([
    "ගඟ අද්දර මා සිහිල් සෙනේ සැනහී",
    "හද සන්තක විය අනුහස් ආසිරි ගී",
    "ඔබ හමුවේ මා මුව ගොළු වී සිටියා",
    "නෙත් අග කඳුළක් සඟවා මා ගියා",
    "යළි එන තුරු මා බලා සිටින්නම්",
    "සඳ එළියේ ඔබේ සෙවනැල්ල සොයා",
    "නිදි නැති රැයක මා තනිවම ඉන්නම්",
])
THIRD_LYRICS = "\n".join([
    "කුරුල්ලනේ කුරුල්ලනේ වනේ ඉගිලෙන",
    "පියාපත් සලා මගේ ගමට එනු මැනවි",
    "කඳු මුදුනේ මීදුම් වළාකුළු පාවේ",
    "දිය ඇල්ලේ සීතල වතුර ගලා යයි",
    "පුංචි ගෙදර අම්මා බලා ඉන්නවා",
    "හැන්දෑ අහසේ රතු පාට වලාකුළු",
])


def row(**kw):
    base = {c: "" for c in EXPECTED_COLUMNS}
    base.update({
        "id": "a1", "name": "Epa Numba Sanda Wenna", "name_si": "එපා නුඹ සද වෙන්න",
        "singers": "Nuwandhika Senarathne", "singers_si": "නුවන්දිකා සේනාරත්න",
        "singer_ids": "3320", "singer_count": "1", "lyrics": LYRICS,
        "updated_at": "2026-05-31T18:30:00.000Z",
    })
    base.update(kw)
    return base


class TextTests(unittest.TestCase):
    def test_slugify(self):
        self.assertEqual(slugify("Epa Numba Sanda Wenna"), "epa-numba-sanda-wenna")
        self.assertEqual(slugify("  Mal Pipila!! (Remix) "), "mal-pipila-remix")

    def test_mixed_title_uses_latin_part(self):
        self.assertEqual(slug_base("කල්පනා ලොව මල් වනේ- kalpana lowa mal wane"),
                         ("kalpana-lowa-mal-wane", False))

    def test_sinhala_only_title_falls_back_to_romanised(self):
        slug, fallback = slug_base("රන් තරු පායන අහස", "රන් තරු පායන අහස")
        self.assertTrue(fallback)
        self.assertEqual(slug, "ran-tharu-payana-ahasa")

    def test_romanize(self):
        self.assertEqual(romanize_sinhala("මල්"), "mal")
        self.assertEqual(romanize_sinhala("සීත"), "seetha")

    def test_lyrics_keep_lines_and_fix_zwj(self):
        raw = "ප් ‍රාර්ථනා  ගඟ \r\n\r\n\r\n\r\nදෙවන⁣ පේළිය  "
        self.assertEqual(clean_lyrics(raw), "ප්‍රාර්ථනා ගඟ\n\nදෙවන පේළිය")


class YouTubeTests(unittest.TestCase):
    def test_formats(self):
        self.assertEqual(video_id("https://www.youtube.com/watch?v=6n5G1A2ulto"), "6n5G1A2ulto")
        self.assertEqual(video_id("https://youtu.be/vmIZVLgnoW4?si=x"), "vmIZVLgnoW4")
        self.assertEqual(video_id("https://www.youtube.com/shorts/vmIZVLgnoW4"), "vmIZVLgnoW4")

    def test_wrapped_links(self):
        fb = ("https://l.facebook.com/l.php?u=https%3A%2F%2Fyoutu.be%2FH6K1PW2bTZ0"
              "%3Ffbclid%3DIwAR1&h=AT0")
        self.assertEqual(video_id(fb), "H6K1PW2bTZ0")
        outlook = ("https://apc01.safelinks.protection.outlook.com/?url=https%3A%2F%2F"
                   "youtu.be%2FvmIZVLgnoW4%3Fsi%3Dabc&data=05")
        self.assertEqual(video_id(outlook), "vmIZVLgnoW4")

    def test_unusable(self):
        for bad in ("-", "", None, "මටත් ප්‍රේමය", "https://www.youtube.com/watch?v=-",
                    "https://www.google.com/search?q=song&tbm=vid",
                    "http://www.fmderana.lk/sinhala-music-videos/1790/x"):
            self.assertIsNone(video_id(bad), bad)


class RecordTests(unittest.TestCase):
    def test_empty_fields_are_left_out(self):
        song = compact(to_song(row()))
        for key in ("lyricist", "composer", "album_name", "youtube", "youtube_link_raw", "src_id", "status"):
            self.assertNotIn(key, song)
        self.assertEqual(song["singers"], [
            {"id": "3320", "name": "Nuwandhika Senarathne", "name_si": "නුවන්දිකා සේනාරත්න"}])

    def test_no_singer_means_no_singers_key(self):
        song = compact(to_song(row(singers="", singers_si="", singer_ids="", singer_count="0")))
        self.assertNotIn("singers", song)

    def test_multiple_singers_pair_up(self):
        song = to_song(row(singers="A One; B Two", singers_si="ඒ; බී", singer_ids="9; 49"))
        self.assertEqual([s["id"] for s in song["singers"]], ["9", "49"])
        self.assertEqual(song["singers"][1]["name_si"], "බී")

    def test_unusable_youtube_kept_raw(self):
        link = "https://www.google.com/search?q=x"
        song = to_song(row(youtube_link=link, youtube_url=link))
        self.assertIsNone(song["youtube"])
        self.assertEqual(song["youtube_link_raw"], link)


class QualityTests(unittest.TestCase):
    def test_indexable(self):
        self.assertEqual(quality.base_reasons(to_song(row())), [])

    def test_reasons(self):
        song = to_song(row(name_si="", singer_ids="", singers="", singers_si="",
                           lyrics="one\ntwo", status="draft"))
        self.assertEqual(quality.base_reasons(song),
                         ["missing_name_si", "missing_singers", "lyrics_thin", "status_not_published"])

    def test_empty_status_counts_as_published(self):
        self.assertNotIn("status_not_published", quality.base_reasons(to_song(row(status=""))))
        self.assertNotIn("status_not_published", quality.base_reasons(to_song(row(status="Published"))))

    def test_score(self):
        song = to_song(row(writer_id="1", writer_name="W", composer_id="2", composer_name="C",
                           album="X", youtube_link="https://youtu.be/vmIZVLgnoW4"))
        self.assertEqual(quality.completeness_score(song), 7)


class DedupeTests(unittest.TestCase):
    def test_similarity(self):
        a, b = dedupe.shingles(LYRICS), dedupe.shingles(LYRICS.replace("\n", " ... "))
        self.assertEqual(dedupe.jaccard(a, b), 1.0)
        self.assertLess(dedupe.jaccard(a, dedupe.shingles(OTHER_LYRICS)), 0.2)


class BuildTests(unittest.TestCase):
    def rows(self):
        return [
            row(id="a1", youtube_link="https://youtu.be/vmIZVLgnoW4"),
            row(id="a2", name="Epa Numba Sanda Wenna", lyrics=LYRICS + "\n"),   # duplicate, weaker
            row(id="b1", name="Gaga Addara", name_si="ගඟ අද්දර", lyrics=OTHER_LYRICS),
            row(id="c1", name="Gaga Addara", name_si="ගඟ අද්දර", lyrics=OTHER_LYRICS[::-1],
                singers="Other", singers_si="වෙන", singer_ids="77"),
            row(id="d1", name="No Singer", name_si="ගායකයෙක් නැත", singers="", singers_si="",
                singer_ids="", singer_count="0", lyrics=THIRD_LYRICS),
        ]

    def test_build(self):
        result = build(self.rows(), SlugRegistry())
        songs = {s["id"]: s for s in result["songs"]}
        self.assertEqual(len(songs), 5)  # nothing dropped
        self.assertEqual(songs["a2"]["duplicate_of"], "a1")
        self.assertIn("near_duplicate", songs["a2"]["noindex_reasons"])
        self.assertFalse(songs["a2"]["index"])
        self.assertTrue(songs["a1"]["index"])
        self.assertEqual(songs["a1"]["slug"], "epa-numba-sanda-wenna")
        # same title, different singer -> singer slug appended
        self.assertEqual({songs["b1"]["slug"], songs["c1"]["slug"]},
                         {"gaga-addara", "gaga-addara-other"})
        self.assertNotIn("singers", songs["d1"])
        self.assertEqual(songs["d1"]["noindex_reasons"], ["missing_singers"])
        # related links only point at indexable songs, never duplicates
        self.assertIn("b1", songs["a1"]["related_song_ids"])
        self.assertNotIn("a2", songs["a1"]["related_song_ids"])
        self.assertNotIn("d1", songs["a1"]["related_song_ids"])
        artists = {a["id"]: a for a in result["artists"]}
        self.assertEqual(artists["3320"]["song_count"], 3)
        self.assertEqual(artists["3320"]["indexable_song_count"], 2)
        self.assertTrue(artists["3320"]["hub_indexable"])
        self.assertFalse(artists["77"]["hub_indexable"])

    def test_slugs_never_change(self):
        reg = SlugRegistry({"songs": {"a1": "my-old-slug"}})
        result = build(self.rows(), reg)
        songs = {s["id"]: s for s in result["songs"]}
        self.assertEqual(songs["a1"]["slug"], "my-old-slug")
        # rerun with the saved registry gives identical slugs
        again = build(self.rows(), SlugRegistry(reg.maps))
        self.assertEqual({s["id"]: s["slug"] for s in again["songs"]},
                         {s["id"]: s["slug"] for s in result["songs"]})


if __name__ == "__main__":
    unittest.main()


class CategoryTests(unittest.TestCase):
    CATS = Categories({
        "placeholders": [{"id": "47", "name": "Unknown"}],
        "collections": [{"id": "2543", "name": "Stage Drama Songs"}, {"name": "Cartoon Songs"}],
    })

    def build(self, rows):
        return build(rows, SlugRegistry(), categories=self.CATS)

    def test_unknown_singer_is_dropped(self):
        song = self.build([row(singers="Unknown", singers_si="Unknown", singer_ids="47")])["songs"][0]
        self.assertNotIn("singers", song)
        self.assertIn("missing_singers", song["noindex_reasons"])

    def test_unknown_matched_by_name_with_other_id(self):
        song = self.build([row(singers="unknown;Nuwandhika Senarathne",
                               singers_si="Unknown;නුවන්දිකා සේනාරත්න",
                               singer_ids="999;3320")])["songs"][0]
        self.assertEqual([p["id"] for p in song["singers"]], ["3320"])

    def test_category_becomes_collection_and_song_stays_indexable(self):
        result = self.build([row(singers="Stage Drama Songs", singers_si="වේදිකා නාට්‍ය ගීත",
                                 singer_ids="2543")])
        song = result["songs"][0]
        self.assertNotIn("singers", song)
        self.assertTrue(song["index"])
        self.assertEqual(song["collections"], [
            {"slug": "stage-drama-songs", "name": "Stage Drama Songs", "name_si": "වේදිකා නාට්‍ය ගීත"},
        ])
        self.assertEqual(result["collections"][0]["slug"], "stage-drama-songs")
        self.assertEqual(result["collections"][0]["song_ids"], [song["id"]])
        self.assertEqual(result["artists"], [])

    def test_collection_next_to_a_real_singer(self):
        song = self.build([row(singers="Cartoon Songs;Nuwandhika Senarathne",
                               singers_si="කාටූන් ගීත;නුවන්දිකා සේනාරත්න",
                               singer_ids="1500;3320")])["songs"][0]
        self.assertEqual([p["id"] for p in song["singers"]], ["3320"])
        self.assertEqual([c["slug"] for c in song["collections"]], ["cartoon-songs"])

    def test_placeholder_lyricist_is_dropped(self):
        song = self.build([row(writer_id="47", writer_name="Unknown")])["songs"][0]
        self.assertNotIn("lyricist", song)

    def test_collection_slugs_are_kept_across_runs(self):
        slugs = SlugRegistry()
        r = row(singers="Stage Drama Songs", singer_ids="2543")
        build([r], slugs, categories=self.CATS)
        self.assertEqual(slugs.get("collections", "2543"), "stage-drama-songs")
        again = build([r], SlugRegistry({"collections": {"2543": "drama"}}), categories=self.CATS)
        self.assertEqual(again["songs"][0]["collections"][0]["slug"], "drama")
