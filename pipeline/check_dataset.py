#!/usr/bin/env python3
"""Safety checks run by CI after the pipeline.

Compares the slug registry and stats against a baseline (the versions on the
base branch, or before the push) and fails if:
  - any existing song, artist or album slug was changed or removed
    (that would break a live URL)
  - the song count dropped by more than --max-drop (a broken or partial export)

Usage:
  python3 pipeline/check_dataset.py --base-slugs base-slugs.json \\
      --base-stats base-stats.json [--summary $GITHUB_STEP_SUMMARY]
"""

import argparse
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KINDS = ("songs", "artists", "albums", "collections")


def load(path):
    if not path or not os.path.exists(path) or os.path.getsize(path) == 0:
        return {}
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def check_slugs(base, head):
    """Return a list of human-readable problems."""
    problems = []
    for kind in KINDS:
        before, after = base.get(kind, {}), head.get(kind, {})
        for key, slug in sorted(before.items()):
            if key not in after:
                problems.append(f"{kind}: slug `{slug}` (id {key}) was removed")
            elif after[key] != slug:
                problems.append(f"{kind}: id {key} changed from `{slug}` to `{after[key]}`")
    return problems


def check_count(base_stats, head_stats, max_drop):
    before = base_stats.get("songs_total")
    after = head_stats.get("songs_total")
    if not before or after is None:
        return []
    if after < before * (1 - max_drop):
        return [f"song count dropped from {before} to {after} "
                f"(more than {max_drop:.0%}); check the export is complete"]
    return []


def summary_lines(head_stats, problems):
    lines = ["## Data pipeline checks", ""]
    if problems:
        lines += ["**Failed**", ""] + [f"- {p}" for p in problems[:50]]
        if len(problems) > 50:
            lines.append(f"- ... and {len(problems) - 50} more")
    else:
        lines.append("All checks passed: no slug changed or removed, song count OK.")
    if head_stats:
        s = head_stats
        lines += [
            "",
            "| Songs | Indexable | Noindex | Near-duplicates | Artists (hubs) | Albums (pages) |",
            "|---:|---:|---:|---:|---:|---:|",
            f"| {s.get('songs_total')} | {s.get('songs_indexable')} | {s.get('songs_noindex')} "
            f"| {s.get('songs_marked_duplicate')} | {s.get('artists_total')} "
            f"({s.get('artists_hub_indexable')}) | {s.get('albums_total')} ({s.get('albums_with_page')}) |",
        ]
    return lines


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--base-slugs", required=True)
    ap.add_argument("--base-stats", default="")
    ap.add_argument("--slugs", default=os.path.join(REPO, "data/slugs.json"))
    ap.add_argument("--stats", default=os.path.join(REPO, "data/stats.json"))
    ap.add_argument("--max-drop", type=float, default=0.05,
                    help="largest allowed fall in song count, as a fraction (default %(default)s)")
    ap.add_argument("--summary", default="", help="file to append a Markdown summary to")
    args = ap.parse_args(argv)

    head_stats = load(args.stats)
    problems = check_slugs(load(args.base_slugs), load(args.slugs))
    problems += check_count(load(args.base_stats), head_stats, args.max_drop)

    text = "\n".join(summary_lines(head_stats, problems)) + "\n"
    print(text)
    if args.summary:
        with open(args.summary, "a", encoding="utf-8") as fh:
            fh.write(text)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
