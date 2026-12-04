#!/usr/bin/env python3
"""Build the SinduHub dataset from a Mathaka CSV export.

Usage:
  python3 pipeline/build_dataset.py --csv data/raw/songs.csv

Writes data/dist/{songs,artists,albums,collections}.json, updates data/slugs.json
(existing slugs are never changed) and writes data/quality-report.md and
data/stats.json.
"""

import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sinduhub_data.build import run  # noqa: E402
from sinduhub_data.dedupe import DEFAULT_THRESHOLD  # noqa: E402
from sinduhub_data.images import DEFAULT_IMAGE_BASE  # noqa: E402

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--csv", default=os.path.join(REPO, "data/raw/songs.csv"))
    ap.add_argument("--out", default=os.path.join(REPO, "data/dist"))
    ap.add_argument("--slugs", default=os.path.join(REPO, "data/slugs.json"))
    ap.add_argument("--report", default=os.path.join(REPO, "data/quality-report.md"))
    ap.add_argument("--stats", default=os.path.join(REPO, "data/stats.json"))
    ap.add_argument("--categories", default=os.path.join(REPO, "data/artist-categories.json"),
                    help="credits that are placeholders or collections, not people")
    ap.add_argument("--threshold", type=float, default=DEFAULT_THRESHOLD,
                    help="lyrics similarity for near-duplicates (default %(default)s)")
    ap.add_argument("--image-base-url", default=DEFAULT_IMAGE_BASE,
                    help="where song images are served; bare file names in the "
                         "image column are joined to it (default %(default)s)")
    args = ap.parse_args(argv)
    if not os.path.exists(args.csv):
        ap.error(f"CSV not found: {args.csv}")
    stats = run(args.csv, args.out, args.slugs, args.report, args.stats, args.threshold,
                args.image_base_url, args.categories)
    print(f"songs {stats['songs_total']}: indexable {stats['songs_indexable']}, "
          f"noindex {stats['songs_noindex']}, near-duplicates {stats['songs_marked_duplicate']}")
    print(f"artists {stats['artists_total']} (hubs {stats['artists_hub_indexable']}), "
          f"albums {stats['albums_total']} (pages {stats['albums_with_page']})")
    print(f"wrote {args.out}, {args.slugs}, {args.report}")


if __name__ == "__main__":
    main()
