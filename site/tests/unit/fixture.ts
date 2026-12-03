import { parseDataset, type Dataset } from "../../src/lib/data";
import { buildFixtureData } from "./helpers";

let cached: Dataset | undefined;

/** The fixture dataset, built once per test file. */
export function fixture(): Dataset {
  cached ??= parseDataset(buildFixtureData());
  return cached;
}
