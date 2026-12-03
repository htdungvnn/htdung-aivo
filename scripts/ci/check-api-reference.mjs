#!/usr/bin/env node
/**
 * Check that the endpoint table of `docs/features/api-reference/README.md` matches
 * the routes the Worker actually serves.
 *
 * The table of the documentation is hand written, so it can drift from the
 * code. This script reads the route specifications of every feature, resolves
 * the mount prefix of the feature from `apps/api/src/index.ts` and compares
 * the two lists.
 *
 * Usage:
 *   node scripts/ci/check-api-reference.mjs
 *
 * Exit code:
 *   0 when the table matches the code
 *   1 when a route is missing from the table or listed but not served
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { toPosixPath } from "../lib/paths.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const apiRoot = join(root, "apps", "api", "src");
const docPath = join(root, "docs", "features", "api-reference", "README.md");

/** The mount prefix of every feature, from `apps/api/src/index.ts`. */
const MOUNTS = {
  auth: "/auth",
  onboarding: "/onboarding",
  nutrition: "/nutrition",
  coach: "/coach",
  body: "/body",
  profile: "/profile",
  analysis: "/analysis",
  dashboard: "/dashboard",
  missions: "/missions",
  schedule: "/schedule",
  "weekly-report": "/reports",
  billing: "/billing",
};

/** The routes the Worker serves outside of a feature. */
const SYSTEM_ROUTES = [
  ["GET", "/health"],
  ["GET", "/openapi.json"],
  ["GET", "/docs"],
];

/**
 * Collect the files of a directory, recursively.
 */
function collect(directory, matcher) {
  const found = [];

  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);

    if (statSync(path).isDirectory()) {
      found.push(...collect(path, matcher));
      continue;
    }

    if (matcher(path)) {
      found.push(path);
    }
  }

  return found;
}

/**
 * Read the routes of every feature.
 */
function readActualRoutes() {
  const routes = [...SYSTEM_ROUTES];

  const files = collect(join(apiRoot, "features"), (path) =>
    path.endsWith(".routes.ts"),
  );

  for (const file of files) {
    // The name of the feature is the name of the directory of the routes.
    // The path is normalised first, because `join` produces backslashes on
    // Windows and the separator of the repository is the forward slash.
    const feature = toPosixPath(file).split("/").at(-2);
    const prefix = MOUNTS[feature];

    if (!prefix) {
      continue;
    }

    const source = readFileSync(file, "utf8");
    const pattern = /method:\s*"([a-z]+)",\s*\n\s*path:\s*"([^"]+)"/g;

    for (const match of source.matchAll(pattern)) {
      const method = match[1].toUpperCase();
      const path = match[2] === "/" ? prefix : `${prefix}${match[2]}`;
      routes.push([method, path]);
    }
  }

  return routes;
}

/**
 * Read the endpoint table of the documentation.
 */
function readDocumentedRoutes() {
  const source = readFileSync(docPath, "utf8");
  const pattern = /^\|\s*`?(GET|POST|PUT|DELETE|PATCH)`?\s*\|\s*`([^`]+)`/gm;
  const routes = [];

  for (const match of source.matchAll(pattern)) {
    routes.push([match[1], match[2]]);
  }

  return routes;
}

const actual = readActualRoutes();
const documented = readDocumentedRoutes();

const actualKeys = new Set(actual.map(([method, path]) => `${method} ${path}`));
const documentedKeys = new Set(
  documented.map(([method, path]) => `${method} ${path}`),
);

const missing = [...actualKeys].filter((key) => !documentedKeys.has(key)).sort();
const extra = [...documentedKeys].filter((key) => !actualKeys.has(key)).sort();

if (missing.length === 0 && extra.length === 0) {
  console.log(
    `The endpoint table matches the code: ${actualKeys.size} routes.`,
  );
  process.exit(0);
}

if (missing.length > 0) {
  console.error("These routes are served but are not documented:");
  for (const key of missing) {
    console.error(`  ${key}`);
  }
}

if (extra.length > 0) {
  console.error("These routes are documented but are not served:");
  for (const key of extra) {
    console.error(`  ${key}`);
  }
}

process.exit(1);
