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
 * Resolve a relative import that Node cannot find.
 */
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (!specifier.startsWith(".") || !context.parentURL) {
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
