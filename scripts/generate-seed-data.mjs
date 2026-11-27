#!/usr/bin/env node
/**
 * Generate the seed of AIVO.
 *
 * The curated food library carries the prices of the foods and the meals, and
 * the program library carries the templates of the weeks. Both are too many
 * rows to write by hand, and a hand-written list would drift away from the
 * packages the moment a food or a template changes.
 *
 * The script reads the packages of `packages/seed` and writes the SQL files
 * of the seed. Its output is committed, so a deploy never depends on this
 * script running.
 *
 * The CI check `scripts/ci/check-seed-data.mjs` re-runs the builders and
 * compares the files, so the packages and the seed never drift apart.
 *
 * Usage:
 *
 *     node scripts/generate-seed-data.mjs
 */

import { writeFile } from "node:fs/promises";
import { register } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

register("./lib/typescript-resolver.mjs", import.meta.url);

const { SEED_FILES, SEED_SQL_DIRECTORY } = await import(
  "../packages/seed/src/index.ts"
);

const here = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(here, "..");
const directory = resolve(workspace, SEED_SQL_DIRECTORY);

for (const seed of SEED_FILES) {
  const path = resolve(directory, seed.file);
  await writeFile(path, seed.build(), "utf8");
  console.log(`wrote ${path.slice(workspace.length + 1)}`);
}
