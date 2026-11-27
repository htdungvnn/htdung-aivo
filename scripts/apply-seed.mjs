#!/usr/bin/env node
/**
 * Apply the seed of AIVO to a database.
 *
 * The seed of AIVO lives in `packages/seed/sql`. The files of the directory
 * hold rows only: the tables are created by the migrations of the API, under
 * `apps/api/migrations`. The script applies the migrations first, so the
 * tables exist when the rows are written, and then the seed.
 *
 * The seed is applied with `wrangler d1 execute --file`, so it runs against
 * the local database of `wrangler dev` and against the remote database of
 * the production, with the same command.
 *
 * Every statement of the seed is `INSERT OR IGNORE`, so applying the seed
 * twice writes the same rows and never fails.
 *
 * Usage:
 *
 *     node scripts/apply-seed.mjs --local
 *     node scripts/apply-seed.mjs --remote
 *
 * The flag is required: the script never guesses whether it writes to the
 * database of a developer or to the database of production.
 *
 * The flag `--seed-only` skips the migrations. A release applies the
 * migrations in its own step, so it runs the seed alone and never applies a
 * migration twice.
 */

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { register } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

register("./lib/typescript-resolver.mjs", import.meta.url);

const { SEED_FILES, SEED_SQL_DIRECTORY } = await import(
  "../packages/seed/src/index.ts"
);

const here = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(here, "..");
const apiDirectory = resolve(workspace, "apps", "api");
const seedDirectory = resolve(workspace, SEED_SQL_DIRECTORY);

/**
 * The flag that decides the target of the script.
 *
 * The script refuses to run without it. A release applies the seed to the
 * remote database and a developer applies it to the local one, and the two
 * must never be confused.
 */
const target = process.argv.find(
  (argument) => argument === "--local" || argument === "--remote",
);

if (!target) {
  console.error(
    "The target of the seed is required: pass `--local` or `--remote`.",
  );
  process.exit(1);
}

/**
 * True when the script applies the rows only.
 */
const seedOnly = process.argv.includes("--seed-only");

/**
 * Run a command of Wrangler in the directory of the API.
 *
 * Wrangler reads the binding of the database from `apps/api/wrangler.jsonc`,
 * so the command runs in the directory of the API and not in the root of the
 * repository.
 */
function wrangler(args) {
  execFileSync("pnpm", ["exec", "wrangler", ...args], {
    cwd: apiDirectory,
    stdio: "inherit",
  });
}

// The migrations create the schema. They are applied first, because a file of
// the seed writes into a table that a migration creates.
if (!seedOnly) {
  console.log("Applying the migrations of the schema.");
  wrangler(["d1", "migrations", "apply", "aivo", target]);
}

// The seed writes the rows.
for (const seed of SEED_FILES) {
  const path = resolve(seedDirectory, seed.file);

  if (!existsSync(path)) {
    console.error(
      `The file ${SEED_SQL_DIRECTORY}/${seed.file} does not exist. Run \`node scripts/generate-seed-data.mjs\`.`,
    );
    process.exit(1);
  }

  console.log(`Applying the seed of ${seed.file}.`);
  wrangler(["d1", "execute", "aivo", target, "--file", path]);
}

console.log("The seed of AIVO is applied.");
