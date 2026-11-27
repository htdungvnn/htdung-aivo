/**
 * The resolver of the TypeScript sources of the workspace.
 *
 * The packages of AIVO import each other without the extension of the file,
 * because TypeScript resolves them and the bundler of the apps does too.
 * Node does not: it needs the exact path.
 *
 * The hook adds the extension of a TypeScript file when the exact path does
 * not resolve. It is registered by the scripts that read the packages, so
 * they can read the real source instead of a copy of it.
 *
 * The hook also resolves the packages of the workspace by their name, such
 * as `@aivo/types`. The scripts of the gate run in a job that installs no
 * dependency, so the symlinks of `node_modules` do not exist there and the
 * name of a package cannot be resolved the usual way. The packages of the
 * workspace are read from their directory instead.
 *
 * Usage:
 *
 *     import { register } from "node:module";
 *     register("./lib/typescript-resolver.mjs", import.meta.url);
 */

import { existsSync } from "node:fs";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/**
 * The extensions the hook tries, in order.
 */
const CANDIDATES = [".ts", ".tsx", "/index.ts"];

/**
 * The directory of the packages of the workspace.
 *
 * It is resolved from the location of this file, so the hook works whatever
 * the directory the script runs in.
 */
const PACKAGES_DIRECTORY = resolvePath(dirname(fileURLToPath(import.meta.url)), "..", "..", "packages");

/**
 * The scope of the packages of AIVO.
 */
const SCOPE = "@aivo/";

/**
 * Resolve an import of a package of the workspace by its name.
 *
 * The package is looked up in the directory of the packages, and the file its
 * `exports` field points at is read. The `exports` field of the packages of
 * AIVO is always the source of the package, so the hook reads the same file
 * the bundler of the apps reads.
 *
 * @returns The resolved module, or `null` when the package is not one of the
 * workspace.
 */
function resolveWorkspacePackage(specifier) {
  if (!specifier.startsWith(SCOPE)) {
    return null;
  }

  const name = specifier.slice(SCOPE.length).split("/")[0];
  const directory = resolvePath(PACKAGES_DIRECTORY, name);
  const manifest = resolvePath(directory, "package.json");

  if (!existsSync(manifest)) {
    return null;
  }

  const target = resolvePath(directory, "src/index.ts");

  if (!existsSync(target)) {
    return null;
  }

  return {
    url: pathToFileURL(target).href,
    shortCircuit: true,
  };
}

/**
 * Resolve a relative import that Node cannot find.
 */
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (!context.parentURL) {
      throw error;
    }

    if (!specifier.startsWith(".")) {
      const workspace = resolveWorkspacePackage(specifier);

      if (workspace) {
        return workspace;
      }

      throw error;
    }

    const parent = dirname(fileURLToPath(context.parentURL));
    const base = resolvePath(parent, specifier);

    for (const candidate of CANDIDATES) {
      const path = `${base}${candidate}`;

      if (existsSync(path)) {
        return {
          url: pathToFileURL(path).href,
          shortCircuit: true,
        };
      }
    }

    throw error;
  }
}
