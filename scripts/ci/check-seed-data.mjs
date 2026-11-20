#!/usr/bin/env node
/**
 * Check that the seed of the common data matches the packages.
 *
 * The curated food library carries the prices, and the program library
 * carries the templates of the weeks. The migration is generated from those
 * packages, and the generated file is committed, so a deploy never depends
 * on the generator running.
 *
 * The check re-runs the builder and compares the rows with the committed
 * migration. A food that was added, a price that was changed or a template
 * that was edited without regenerating the migration is a failure: the seed
 * and the packages would silently disagree.
 *
 * Usage:
 *   node scripts/ci/check-seed-data.mjs
 *
 * Exit code:
 *   0 when the seed matches the packages
 *   1 when the seed has drifted
 */

import { readFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

register(pathToFileURL(resolve(root, "scripts/lib/typescript-resolver.mjs")));

const MIGRATION = resolve(
  root,
  "apps/api/migrations/0022_aivo_common_data.sql",
);

const { buildMigration } = await import(
  resolve(root, "scripts/lib/generate-seed-data-core.mjs")
);

const committed = readFileSync(MIGRATION, "utf8");
const generated = buildMigration();

if (committed === generated) {
  console.log("The seed of the common data matches the packages.");
  process.exit(0);
}

console.error("The seed of the common data does not match the packages.");
console.error(
  "Run `node scripts/generate-seed-data.mjs` and commit the migration it writes.",
);

const committedRows = committed.split("\n").filter((line) => line.startsWith("  ("));
const generatedRows = generated.split("\n").filter((line) => line.startsWith("  ("));

console.error(
  `The migration holds ${committedRows.length} rows and the packages produce ${generatedRows.length}.`,
);

process.exit(1);
