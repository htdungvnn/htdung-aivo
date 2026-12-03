#!/usr/bin/env node
/**
 * Check that the seed of AIVO matches the packages.
 *
 * The curated food library carries the prices, the program library carries
 * the templates of the weeks and the coach catalogue carries the exercises
 * that have a guide. The files of the seed are generated from those packages,
 * and the generated files are committed, so a deploy never depends on the
 * generator running.
 *
 * The check re-runs the builders and compares the files with the committed
 * ones. A food that was added, a price that was changed or a template that
 * was edited without regenerating the seed is a failure: the seed and the
 * packages would silently disagree.
 *
 * The check also builds a fresh database from the migrations of the API and
 * the files of the seed, and asserts that the rows are there. A file of the
 * seed that names a table no migration creates is a failure here, not in
 * production.
 *
 * Usage:
 *   node scripts/ci/check-seed-data.mjs
 *
 * Exit code:
 *   0 when the seed matches the packages and the database holds the rows
 *   1 when the seed has drifted or the database does not hold the rows
 */

import { readFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

register(pathToFileURL(resolve(root, "scripts/lib/typescript-resolver.mjs")));

const { SEED_FILES, SEED_SQL_DIRECTORY } = await import(
  pathToFileURL(resolve(root, "packages/seed/src/index.ts")).href
);

const directory = resolve(root, SEED_SQL_DIRECTORY);
const failures = [];

// The first check compares the committed files with the output of the
// builders.
for (const seed of SEED_FILES) {
  const path = resolve(directory, seed.file);
  let committed = "";

  try {
    committed = readFileSync(path, "utf8");
  } catch {
    failures.push(
      `The file ${SEED_SQL_DIRECTORY}/${seed.file} does not exist. Run \`node scripts/generate-seed-data.mjs\`.`,
    );
    continue;
  }

  const generated = seed.build();

  // The comparison ignores the line endings.
  //
  // The builders write the seed with a newline of `\n`, and the files are
  // committed with a newline of `\n`. A checkout on Windows holds the files
  // with CRLF, because Git converts the line endings of the text files when
  // it writes them to the disk. The comparison of the bytes then failed on
  // the Windows runner, and it reported a difference that did not exist.
  //
  // The seed is applied to the database, and SQLite accepts both endings, so
  // the line endings of the file are not part of the content of the seed.
  const committedNormalized = committed.replace(/\r\n/g, "\n");

  if (committedNormalized === generated) {
    console.log(`${seed.file} matches the packages.`);
    continue;
  }

  const committedRows = committedNormalized
    .split("\n")
    .filter((line) => line.startsWith("  ("));
  const generatedRows = generated.split("\n").filter((line) => line.startsWith("  ("));

  failures.push(
    `The file ${SEED_SQL_DIRECTORY}/${seed.file} does not match the packages. ` +
      `It holds ${committedRows.length} rows and the packages produce ${generatedRows.length}. ` +
      "Run `node scripts/generate-seed-data.mjs` and commit the files it writes.",
  );
}

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(failure);
  }
  process.exit(1);
}

// The second check builds a fresh database and asserts that the seed is
// applied to it.
//
// The database is built in memory with `node:sqlite`, which needs no
// dependency and no Wrangler, so the check stays fast and runs everywhere
// Node.js runs.
const { DatabaseSync } = await import("node:sqlite");

const database = new DatabaseSync(":memory:");

const applyFile = (path) => {
  const sql = readFileSync(path, "utf8");
  database.exec(sql);
};

// The migrations of the API create the schema.
const { readdirSync } = await import("node:fs");
const migrationsRoot = resolve(root, "apps", "api", "migrations");

for (const name of readdirSync(migrationsRoot).sort()) {
  if (!name.endsWith(".sql")) {
    continue;
  }

  applyFile(resolve(migrationsRoot, name));
}

// The files of the seed write the rows.
for (const seed of SEED_FILES) {
  applyFile(resolve(directory, seed.file));
}

// The rows of every table of the seed are asserted, so a file that writes
// nothing is a failure.
const expectations = [
  { table: "ai_control", column: "id", pattern: "%" },
  { table: "nutrition_price_observation", column: "id", pattern: "price-%" },
  { table: "catalog_program_template", column: "id", pattern: "template-%" },
  { table: "catalog_exercise_guide", column: "exercise_id", pattern: "%" },
];

for (const { table, column, pattern } of expectations) {
  const row = database
    .prepare(`SELECT count(*) AS total FROM "${table}" WHERE "${column}" LIKE ?`)
    .get(pattern);

  const total = Number(row.total ?? 0);

  if (total === 0) {
    failures.push(`The table ${table} holds no row after the seed was applied.`);
  } else {
    console.log(`The table ${table} holds ${total} rows.`);
  }
}

database.close();

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(failure);
  }
  process.exit(1);
}

console.log("The seed of AIVO matches the packages and applies to a fresh database.");
