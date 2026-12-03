#!/usr/bin/env node
/**
 * Copies the sample song images into dist/img/songs/ for local previews and
 * browser tests. On the server the real images live in a media folder outside
 * the build, so the build itself never contains them.
 */
import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const target = path.join(root, "dist/img/songs");
if (!existsSync(path.join(root, "dist"))) {
  console.error("No build found. Run npm run build first.");
  process.exit(1);
}
mkdirSync(target, { recursive: true });
cpSync(path.join(root, "tests/fixtures/img"), target, { recursive: true });
console.log(`Copied sample images to ${path.relative(root, target)}/`);
