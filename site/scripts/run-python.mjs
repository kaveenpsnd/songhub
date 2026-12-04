#!/usr/bin/env node
/**
 * Runs a Python 3 script with whichever launcher this machine has:
 * `python3` (Linux, macOS), `python` or `py -3` (Windows).
 *
 *   node scripts/run-python.mjs ../pipeline/build_dataset.py --csv ...
 */
import { spawnSync } from "node:child_process";

const candidates = [["python3"], ["python"], ["py", "-3"]];
const args = process.argv.slice(2);

for (const [cmd, ...pre] of candidates) {
  const probe = spawnSync(cmd, [...pre, "-c", "import sys; sys.exit(sys.version_info[0] != 3)"], {
    stdio: "ignore",
  });
  if (probe.error || probe.status !== 0) continue;
  const run = spawnSync(cmd, [...pre, ...args], { stdio: "inherit" });
  process.exit(run.status ?? 1);
}
console.error("Python 3 was not found. Install it from https://www.python.org/downloads/");
process.exit(1);
