#!/usr/bin/env node
/**
 * Generate the AIVO mark as a template image for the tab bar.
 *
 * The mark is the icon of the Coach destination. The tab bar tints it with
 * its own colour, so the image carries the mark in white on a transparent
 * background: a template image on iOS and a tinted image on Android.
 *
 * The geometry comes from `@aivo/theme`, the same source the Web app and the
 * app icon are drawn from, so every surface of AIVO shows the very same
 * shape.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { AIVO_MARK_PATH, AIVO_MARK_SIZE } from "../packages/theme/src/mark.ts";
import { renderMark } from "../packages/theme/src/mark-render.ts";
import { encodePng } from "../packages/theme/src/png.ts";

const here = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(here, "..");

/**
 * The size of the generated image, in pixels.
 *
 * The mark is drawn in an 18 × 18 space and scaled to the size of the asset,
 * so it matches the other tab icons of the bar.
 */
const SIZE = 24;

/**
 * The scales the platform ships an asset at.
 */
const SCALES = [1, 2, 3];

const directory = resolve(workspace, "apps/mobile/assets/images/tabIcons");

await mkdir(directory, { recursive: true });

// The mark ships at the same scales as the other tab icons, so the tab bar
// renders every icon of the bar at the same size.
for (const scale of SCALES) {
  const suffix = scale === 1 ? "" : `@${scale}x`;
  const size = SIZE * scale;

  // The mark is drawn in white. The tab bar recolours a template image, so
  // the colour of the pixels themselves does not matter.
  const pixels = renderMark({
    path: AIVO_MARK_PATH,
    viewBox: AIVO_MARK_SIZE,
    size,
    ratio: 0.86,
    color: [255, 255, 255],
    background: null,
  });

  await writeFile(
    resolve(directory, `aivo-mark${suffix}.png`),
    encodePng(size, size, pixels),
  );
}

console.log(`The AIVO mark was written to ${directory}.`);
