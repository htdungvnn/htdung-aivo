#!/usr/bin/env node
/**
 * Check that the repository holds exactly one lock file: the one of pnpm.
 *
 * AIVO is a pnpm workspace. The root `package.json` pins the package manager
 * with the `packageManager` field, every job of every workflow installs with
 * `pnpm install --frozen-lockfile`, and EAS reads the same field to choose
 * pnpm for the mobile build. The single lock file of the repository is
 * therefore `pnpm-lock.yaml`, at the root.
 *
 * A second lock file is not merely redundant. It describes a dependency tree
 * that nothing installs, so it drifts away from the tree that is really
 * built, and it hides the advisories of that tree from `pnpm audit`.
 *
 * It also breaks Dependabot. The npm ecosystem of Dependabot reads the npm
 * lock file of a directory, and the security update of an advisory that it
 * finds in a stale lock file is opened against that file. The updater then
 * runs `npm update` in that directory, where the `workspace:` protocol of the
 * pnpm workspace cannot be resolved, so the update is impossible and the
 * security run fails with `security_update_not_possible`. The run of the
 * 24th of November 2026 failed that way, on the `glob` and the `minimatch`
 * advisories of a lock file that no install had used since the monorepo was
 * created.
 *
 * The check reads the tracked files of the repository, so a file that is
 * git-ignored but present on the disk never fails the gate, and a file that
 * was committed on purpose fails it.
 *
 * Usage:
 *   node scripts/ci/check-lock-files.mjs
 *
 * Exit code:
 *   0 when the repository holds the one lock file of pnpm
 *   1 when another lock file is tracked, or when the lock file of pnpm is
 *     missing
 */

import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/**
 * The lock file of pnpm, at the root of the repository.
 */
const PNPM_LOCK_FILE = "pnpm-lock.yaml";

/**
 * The lock files of the other package managers.
 *
 * They are listed one by one because each one has its own name, and a
 * pattern would also match a file that is not a lock file.
 */
const FOREIGN_LOCK_FILES = [
  "package-lock.json",
  "npm-shrinkwrap.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
];

/**
 * The tracked files of the repository.
 */
function trackedFiles() {
  const output = execFileSync("git", ["ls-files"], {
    cwd: root,
    encoding: "utf8",
  });

  return output.split("\n").filter((file) => file.length > 0);
}

const files = trackedFiles();
const findings = [];

// A lock file of another package manager is tracked. It describes a tree that
// nothing installs, and Dependabot would open its security updates against
// it.
for (const file of files) {
  const name = file.slice(file.lastIndexOf("/") + 1);

  if (FOREIGN_LOCK_FILES.includes(name)) {
    findings.push({
      file,
      reason: "a lock file of another package manager is tracked",
    });
  }
}

// A lock file of pnpm below the root describes a second project inside the
// workspace. The `pnpm-workspace.yaml` of the root lists the workspaces, and
// a nested lock file makes pnpm treat its directory as a project of its own.
for (const file of files) {
  if (!file.endsWith(PNPM_LOCK_FILE)) {
    continue;
  }

  if (file !== PNPM_LOCK_FILE) {
    findings.push({
      file,
      reason: "a lock file of pnpm is tracked below the root of the repository",
    });
  }
}

// The lock file of pnpm is the one that describes the tree that is built. Its
// absence means that the install of CI resolves the versions again, and the
// build is no longer reproducible.
if (!files.includes(PNPM_LOCK_FILE)) {
  findings.push({
    file: PNPM_LOCK_FILE,
    reason: "the lock file of pnpm is missing",
  });
}

if (findings.length === 0) {
  console.log(`The repository holds only ${PNPM_LOCK_FILE}.`);
  process.exit(0);
}

console.error("The lock files of the repository are wrong:");
for (const finding of findings) {
  console.error(`  ${finding.file}  ${finding.reason}`);
}

console.error("");
console.error(
  "The workspace is a pnpm workspace: the root `package.json` pins the package manager, every job installs with `pnpm install --frozen-lockfile`, and the lock file of the tree that is really built is `pnpm-lock.yaml` at the root.",
);
console.error(
  "Remove the lock file of another package manager, and let `pnpm install` write `pnpm-lock.yaml`.",
);

process.exit(1);
