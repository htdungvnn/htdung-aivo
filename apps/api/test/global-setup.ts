import { readD1Migrations } from "@cloudflare/vitest-plugin";
import type { D1Migration } from "@cloudflare/vitest-plugin";

/**
 * Reads the D1 migrations in Node and hands them to the worker runtime.
 *
 * `readD1Migrations` touches the filesystem, so it cannot run inside the
 * Workers runtime. The migrations are read once here and provided to the
 * tests through the Vitest context.
 */
export async function setup(
  context: { provide: (key: string, value: unknown) => void },
): Promise<void> {
  const migrations: D1Migration[] = await readD1Migrations("migrations");

  context.provide("d1Migrations", migrations);
}
