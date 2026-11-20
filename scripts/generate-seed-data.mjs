#!/usr/bin/env node
/**
 * Generate the seed of the common data of AIVO.
 *
 * The curated food library carries the prices of the foods and the meals,
 * and the program library carries the templates of the weeks. Both are too
 * many rows to write by hand, and a hand-written list would drift away from
 * the packages the moment a food or a template changes.
 *
 * The script reads the packages and writes the `INSERT` statements of the
 * migration. Its output is committed inside the migration, so a deploy never
 * depends on this script running.
 *
 * The CI check `check-seed-data.mjs` re-runs the builder and compares the
 * rows, so the packages and the seed never drift apart.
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

const { buildMigration, priceRows, templateRows } = await import(
  "./lib/generate-seed-data-core.mjs"
);

const here = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(here, "..");

const MIGRATION = resolve(
  workspace,
  "apps/api/migrations/0022_aivo_common_data.sql",
);

await writeFile(MIGRATION, buildMigration(), "utf8");

console.log(
  `wrote ${MIGRATION.slice(workspace.length + 1)}: ${priceRows().length} prices and ${templateRows().length} templates.`,
);
