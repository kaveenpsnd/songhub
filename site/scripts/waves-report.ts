/**
 * Prints how many songs each wave releases, as a Markdown table.
 *
 *   npm run waves            (uses SITE_DATA_DIR and SITE_WAVES_FILE like the build)
 *
 * In GitHub Actions the table also goes to the job summary.
 */
import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  buildDate,
  loadReleases,
  wavesFile,
  type WaveArtist,
  type WaveSong,
} from "../src/lib/waves.ts";

const dir = path.resolve(process.env.SITE_DATA_DIR ?? "../data/dist");
const read = <T>(file: string): T => JSON.parse(readFileSync(path.join(dir, file), "utf-8")) as T;
const songs = read<WaveSong[]>("songs.json");
const artists = read<WaveArtist[]>("artists.json");
const today = buildDate();
const file = wavesFile();
const releases = loadReleases(file, songs, artists, today);

const indexable = songs.filter((s) => s.index).length;
let total = 0;
const rows = releases.waves.map((w) => {
  total += w.songIds.length;
  const status = w.released ? "released" : w.release ? `scheduled` : "no date yet";
  return `| ${w.name} | ${w.release ?? ""} | ${status} | ${w.songIds.length} | ${total} |`;
});
const live = releases.waves.filter((w) => w.released).reduce((n, w) => n + w.songIds.length, 0);
const report = [
  `### Release waves (${path.relative(process.cwd(), file)}, built ${today})`,
  "",
  "| Wave | Release date | Status | Songs added | Running total |",
  "| --- | --- | --- | ---: | ---: |",
  ...rows,
  "",
  `${live} of ${indexable} indexable songs are released. ${indexable - total} indexable songs are in no wave yet.`,
  "",
].join("\n");

console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
