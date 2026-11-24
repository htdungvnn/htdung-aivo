#!/usr/bin/env node
/**
 * Render the badge of the AIVO brand as a raw PNG and print its path.
 *
 * The master file of the logo and the scripts that compare the assets use
 * it, so the badge of the brand is always the one of the shared geometry and
 * never a second drawing of it.
 *
 * Usage:
 *
 *     node scripts/render-brand-badge.mjs [size]
 */
import { writeFile } from "node:fs/promises";
import { register } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

register("./lib/typescript-resolver.mjs", import.meta.url);

const { renderBrandLockup } = await import(
  "../packages/theme/src/brand-mark-render.ts"
);
const { encodePng } = await import("../packages/theme/src/png.ts");

const size = Number.parseInt(process.argv[2] ?? "512", 10);

const pixels = renderBrandLockup({ size, ratio: 1, background: null });

const path = join(tmpdir(), `aivo-brand-badge-${size}.png`);

await writeFile(path, encodePng(size, size, pixels));

process.stdout.write(path);
