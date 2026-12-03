#!/usr/bin/env node
/**
 * Check that the route table of the documentation matches the code.
 *
 * `packages/navigation/src/routes.ts` owns the route tree of the app. The
 * implementation note of the navigation prints the same table, and the two
 * drift apart every time a route is added.
 *
 * This script reads the patterns of the code and the patterns of the note
 * and compares them.
 *
 * Usage:
 *   node scripts/ci/check-navigation-routes.mjs
 *
 * Exit code:
 *   0 when the tables match
 *   1 when a route is missing from one of them
 */

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const routesPath = join(
  root,
  "packages",
  "navigation",
  "src",
  "routes.ts",
);
const notePath = join(
  root,
  "docs",
  "features",
  "navigation",
  "implementation.md",
);

/**
 * The routes of the code.
 */
function readCodeRoutes() {
  const source = readFileSync(routesPath, "utf8");
  const pattern = /pattern:\s*"([^"]+)"/g;
  const routes = [];

  for (const match of source.matchAll(pattern)) {
    routes.push(match[1]);
  }

  return routes;
}

/**
 * The routes of the note.
 *
 * The table of the note is a fenced block of paths, one per line. The block
 * is the one that follows the sentence that names the route table.
 */
function readNoteRoutes() {
  const source = readFileSync(notePath, "utf8");

  // The block of the note is a fenced block of paths, one per line.
  //
  // The line endings are normalised first: the checkout of a Windows runner
  // holds the file with CRLF, and the pattern of the fence looks for a
  // newline right after the backticks, so the block was never found on
  // Windows and the check failed with "The route table of the note could not
  // be found".
  const normalized = source.replace(/\r\n/g, "\n");
  const blocks = [...normalized.matchAll(/```text\n([\s\S]*?)```/g)].map(
    (match) => match[1],
  );

  const block = blocks.find((candidate) =>
    candidate.split("\n").every((line) => line.trim() === "" || line.startsWith("/")),
  );

  if (!block) {
    throw new Error("The route table of the note could not be found.");
  }

  return block
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("/"));
}

const code = readCodeRoutes();
const note = readNoteRoutes();

const codeKeys = new Set(code);
const noteKeys = new Set(note);

const missing = [...codeKeys].filter((route) => !noteKeys.has(route)).sort();
const extra = [...noteKeys].filter((route) => !codeKeys.has(route)).sort();

if (missing.length === 0 && extra.length === 0) {
  console.log(`The route table of the note matches the code: ${code.length} routes.`);
  process.exit(0);
}

if (missing.length > 0) {
  console.error("These routes are in the code but not in the note:");
  for (const route of missing) {
    console.error(`  ${route}`);
  }
}

if (extra.length > 0) {
  console.error("These routes are in the note but not in the code:");
  for (const route of extra) {
    console.error(`  ${route}`);
  }
}

process.exit(1);
