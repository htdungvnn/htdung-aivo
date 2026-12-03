#!/usr/bin/env node
/**
 * Check that the migrations the documentation names exist.
 *
 * A migration is the name of a file, and a file is renamed or replaced when
 * the schema changes. When the documentation names a migration that does not
 * exist any more, the reader looks for a file that is not there.
 *
 * The migrations of the specifications that are still a draft are allowed to
 * be missing: they name the migration that the implementation will write.
 *
 * Usage:
 *   node scripts/ci/check-doc-migrations.mjs
 *
 * Exit code:
 *   0 when every migration exists
 *   1 when a migration does not exist
 */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { relativePosix } from "../lib/paths.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const docsRoot = join(root, "docs");
const migrationsRoot = join(root, "apps", "api", "migrations");

/**
 * The directories of the documentation that describe the current code.
 */
const LIVE_DIRECTORIES = ["features", "infra", "reviews"];

/**
 * The migrations that the documentation names on purpose, even though they
 * do not exist yet.
 *
 * They belong to the specifications that are still a draft: they name the
 * migration that the implementation will write.
 */
const PLANNED = ["0016_aivo_notifications.sql"];

/**
 * Collect the files of a directory, recursively.
 */
function collect(directory) {
  const found = [];

  for (const entry of readdirSync(directory)) {
    if (entry === ".DS_Store") {
      continue;
    }

    const path = join(directory, entry);

    if (statSync(path).isDirectory()) {
      found.push(...collect(path));
      continue;
    }

    if (path.endsWith(".md")) {
      found.push(path);
    }
  }

  return found;
}

const findings = [];

for (const file of collect(docsRoot).sort()) {
  const relativePath = relativePosix(docsRoot, file);

  if (
    !LIVE_DIRECTORIES.some((directory) => relativePath.startsWith(directory))
  ) {
    continue;
  }

  const source = readFileSync(file, "utf8");
  const pattern = /\b(\d{4}_[a-z_]+\.sql)\b/g;

  for (const match of source.matchAll(pattern)) {
    const name = match[1];

    if (PLANNED.includes(name)) {
      continue;
    }

    if (existsSync(join(migrationsRoot, name))) {
      continue;
    }

    const line = source.slice(0, match.index).split("\n").length;

    findings.push({
      file: relativePosix(root, file),
      line,
      name,
    });
  }
}

if (findings.length === 0) {
  console.log("Every migration of the documentation exists.");
  process.exit(0);
}

console.error("These migrations of the documentation do not exist:");
for (const finding of findings) {
  console.error(`  ${finding.file}:${finding.line}  ${finding.name}`);
}

process.exit(1);
