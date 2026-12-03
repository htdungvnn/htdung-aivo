/**
 * The helpers that read the repository of a CI script.
 *
 * The scripts of the gate run on three platforms: macOS, Linux and Windows.
 * The Windows runner is a self-hosted machine, so the scripts run there with
 * the separators of Windows. Two differences matter:
 *
 * 1. `join` and `relative` of `node:path` produce backslashes on Windows,
 *    while the paths of the repository are written with forward slashes.
 *    A path that is compared with a path of the documentation therefore
 *    never matches on Windows, and every check reports a difference that
 *    does not exist.
 * 2. `git ls-files` and `git show` always produce forward slashes, so the
 *    paths that come from git are already in the form of the repository.
 *
 * The helpers below normalise a path to the forward slashes of the
 * repository, so every comparison works the same on the three platforms.
 */

import { relative, sep } from "node:path";

/**
 * Normalise a path to the forward slashes of the repository.
 *
 * A path that comes from `join` or from `relative` holds backslashes on
 * Windows, and a path that comes from git holds forward slashes on every
 * platform. The comparison of the scripts needs one form, and the form of
 * the repository is the forward slash.
 */
export function toPosixPath(path) {
  return sep === "/" ? path : path.split(sep).join("/");
}

/**
 * The path of a file relative to a directory, with forward slashes.
 *
 * It replaces `relative` of `node:path` in the scripts that compare a path
 * with a path of the documentation.
 */
export function relativePosix(from, to) {
  return toPosixPath(relative(from, to));
}
