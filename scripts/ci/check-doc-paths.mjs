#!/usr/bin/env node
/**
 * Check that the files the documentation points at exist.
 *
 * The documentation names the files of the repository in many places: the
 * source of a feature, the migration that created a table, the test that
 * covers a rule. When a file is renamed or moved, the documentation keeps
 * pointing at a path that does not exist any more, and the reader loses the
 * link without any warning.
 *
 * This script reads every path that looks like a path of the repository and
 * checks that it exists.
 *
 * Usage:
 *   node scripts/ci/check-doc-paths.mjs
 *
 * Exit code:
 *   0 when every path exists
 *   1 when a path does not exist
 */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const docsRoot = join(root, "docs");

/**
 * The directories of the documentation that describe the current code.
 *
 * The plans of `docs/plans/` are the history of a piece of work: they name
 * the files as they were when the plan was written, and a file that has been
 * renamed since then does not make the plan wrong. The specifications of
 * `docs/features/` and the guides of `docs/infra/` describe the repository
 * as it is, so a path that does not exist any more is a defect.
 */
const LIVE_DIRECTORIES = ["features", "infra", "reviews"];

/**
 * The roots of the repository a path may start with.
 *
 * A path must name a directory and a file inside it, so the root is never
 * the whole path. It is what tells a path of the repository apart from a
 * domain such as `apps.googleusercontent.com`.
 */
const CODE_ROOTS = ["apps", "packages", "scripts", "docs", ".github"];

/**
 * The paths that the documentation names on purpose, even though they do
 * not exist.
 *
 * They are the files that are git-ignored and local, the files that a plan
 * will create, and the places where the architecture says there is nothing.
 */
const ALLOWED_MISSING = [
  // The local secret files. They are git-ignored, so they exist only on the
  // machine of a developer.
  "apps/api/.dev.vars",
  "apps/api/.dev.vars.local",
  "apps/api/.env.local",
  "apps/web/.env.local",
  "apps/mobile/.env.local",
  ".dev.vars",
  ".env",
  ".env.local",

  // The architecture of the repository says there is no shared database
  // package: the schema and the repositories live in the API.
  "packages/db",

  // The legal documents that the legal feature will write.
  "docs/legal",

  // The shared mobile package that the specification suggests and that the
  // implementation deliberately does not create: the charts of the mobile
  // app depend on native dependencies that the web app must not install.
  "packages/ui-mobile",

  // The build output of the web app. The path is written with an ellipsis
  // because the name of the folder carries the hash of the build.
  "apps/web/.cloudflare/output",
];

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

/**
 * The paths that a line of the documentation names.
 *
 * A path is a sequence of words that start with a known directory of the
 * repository, for example `apps/api/src/features/ai/ai-gate.ts`. The path
 * stops at the first character that cannot be part of it.
 */
function pathsIn(text) {
  const pattern =
    /(?<![\w./-])((?:apps|packages|scripts|docs|\.github)\/[\w./\-*]*)/g;
  const found = [];

  for (const match of text.matchAll(pattern)) {
    found.push(match[1].replace(/[.,;:)\]]+$/, ""));
  }

  return found;
}

/**
 * The regular expression that matches one part of a path.
 */
function toExpression(part) {
  const escaped = part.replace(/[.+^${}()|[\]\\]/g, "\\$&");

  return `^${escaped.replace(/\*/g, "[^/]*")}$`;
}

/**
 * True when the path exists.
 *
 * A path may hold a `*`, in which case it is a pattern. A `**` matches any
 * number of directories, and a single `*` matches any name inside one
 * directory.
 */
function pathExists(path) {
  if (!path.includes("*")) {
    return existsSync(join(root, path));
  }

  const parts = path.split("/").filter((part) => part.length > 0);

  const walk = (current, index) => {
    if (index >= parts.length) {
      return true;
    }

    const part = parts[index];

    if (!existsSync(current)) {
      return false;
    }

    if (part === "**") {
      // `**` matches this directory and every directory below it.
      for (const entry of readdirSync(current)) {
        const child = join(current, entry);

        if (statSync(child).isDirectory() && walk(child, index)) {
          return true;
        }
      }

      return walk(current, index + 1);
    }

    const expression = new RegExp(toExpression(part));

    for (const entry of readdirSync(current)) {
      if (!expression.test(entry)) {
        continue;
      }

      const child = join(current, entry);

      if (index === parts.length - 1) {
        return true;
      }

      if (statSync(child).isDirectory() && walk(child, index + 1)) {
        return true;
      }
    }

    return false;
  };

  return walk(root, 0);
}

const findings = [];

for (const file of collect(docsRoot).sort()) {
  const relativePath = relative(docsRoot, file);

  if (
    !LIVE_DIRECTORIES.some((directory) => relativePath.startsWith(directory))
  ) {
    continue;
  }

  const source = readFileSync(file, "utf8");

  source.split("\n").forEach((line, index) => {
    for (const path of pathsIn(line)) {
      if (!CODE_ROOTS.some((prefix) => path.startsWith(`${prefix}/`))) {
        continue;
      }

      if (ALLOWED_MISSING.some((allowed) => path.startsWith(allowed))) {
        continue;
      }

      if (pathExists(path)) {
        continue;
      }

      findings.push({
        file: relative(root, file),
        line: index + 1,
        path,
      });
    }
  });
}

// The same path is reported once per file, with the lines it appears on.
const grouped = new Map();

for (const finding of findings) {
  const key = `${finding.file} ${finding.path}`;
  const existing = grouped.get(key);

  if (existing) {
    existing.lines.push(finding.line);
    continue;
  }

  grouped.set(key, {
    file: finding.file,
    path: finding.path,
    lines: [finding.line],
  });
}

if (grouped.size === 0) {
  console.log("Every path of the documentation exists.");
  process.exit(0);
}

console.error("These paths of the documentation do not exist:");
for (const finding of [...grouped.values()].sort()) {
  console.error(
    `  ${finding.file}:${finding.lines.join(",")}  ${finding.path}`,
  );
}

process.exit(1);
