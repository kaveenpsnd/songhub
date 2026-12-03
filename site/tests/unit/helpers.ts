import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const SITE_ROOT = path.resolve(import.meta.dirname, "../..");
export const REPO_ROOT = path.resolve(SITE_ROOT, "..");

/** Runs the real pipeline on the fixture CSV into a fresh temp folder. */
export function buildFixtureData(): string {
  const out = mkdtempSync(path.join(tmpdir(), "sinduhub-data-"));
  execFileSync(
    "python3",
    [
      path.join(REPO_ROOT, "pipeline/build_dataset.py"),
      "--csv",
      path.join(SITE_ROOT, "tests/fixtures/songs.csv"),
      "--out",
      out,
      "--slugs",
      path.join(out, "slugs.json"),
      "--report",
      path.join(out, "quality-report.md"),
      "--stats",
      path.join(out, "stats.json"),
    ],
    { stdio: "pipe" },
  );
  return out;
}
