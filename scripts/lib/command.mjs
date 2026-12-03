/**
 * The helpers that run a command of the workspace.
 *
 * The scripts of the gate run on three platforms: macOS, Linux and Windows.
 * The Windows runner is a self-hosted machine, and `pnpm` is installed there
 * as a batch file, not as an executable. Node does not run a batch file
 * directly: `execFileSync("pnpm", …)` fails with `ENOENT` on Windows, and
 * `execFileSync("pnpm.cmd", …)` fails with `EINVAL`, because Node refuses to
 * run a batch file without a shell.
 *
 * The helper below therefore runs the command through `cmd.exe` on Windows,
 * and directly on the other platforms.
 */

import { execFileSync } from "node:child_process";

/** True when the script runs on Windows. */
export const isWindows = process.platform === "win32";

/**
 * Run a command and return its output.
 *
 * @param command The name of the command, for example `pnpm`.
 * @param args The arguments of the command.
 * @param options The options of `execFileSync`. The `cwd` is the directory
 * the command runs in.
 */
export function run(command, args, options = {}) {
  if (!isWindows) {
    return execFileSync(command, args, {
      encoding: "utf8",
      ...options,
    });
  }

  // `cmd.exe` runs the batch file of the command. The arguments are passed
  // one by one, so `cmd.exe` keeps the boundaries of the arguments and a
  // path that holds a space survives the call.
  return execFileSync(
    process.env.ComSpec ?? "cmd.exe",
    ["/d", "/c", command, ...args],
    {
      encoding: "utf8",
      ...options,
    },
  );
}
