#!/usr/bin/env node
/**
 * Generate the tab icons of the app.
 *
 * The icons are template images: the tab bar recolours them with its own
 * colour, so the same file serves the active and the inactive tab.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { renderIcon } from "./lib/png.mjs";

const here = resolve(fileURLToPath(import.meta.url), "..");
const target = resolve(here, "../apps/mobile/assets/images/tabIcons");

/**
 * The base size of a tab icon, in pixels.
 *
 * The tab bar of the platform renders a tab icon at 24 points.
 */
const BASE_SIZE = 24;

/**
 * The scales the platform ships an asset at.
 */
const SCALES = [1, 2, 3];

const ICONS = {
  home: [
    {
      kind: "stroke",
      points: [
        [3.5, 10.5],
        [12, 3.5],
        [20.5, 10.5],
      ],
    },
    {
      kind: "stroke",
      points: [
        [5.5, 9.5],
        [5.5, 20],
        [18.5, 20],
        [18.5, 9.5],
      ],
    },
  ],
  plan: [
    {
      kind: "stroke",
      points: [
        [3.5, 5.5],
        [20.5, 5.5],
        [20.5, 20.5],
        [3.5, 20.5],
      ],
    },
    {
      kind: "stroke",
      points: [
        [3.5, 10],
        [20.5, 10],
      ],
    },
    {
      kind: "stroke",
      points: [
        [7.5, 3],
        [7.5, 7.5],
      ],
    },
    {
      kind: "stroke",
      points: [
        [16.5, 3],
        [16.5, 7.5],
      ],
    },
  ],
  progress: [
    {
      kind: "stroke",
      points: [
        [3.5, 20.5],
        [3.5, 3.5],
        [20.5, 3.5],
        [20.5, 20.5],
      ],
    },
    {
      kind: "stroke",
      points: [
        [7, 16],
        [11, 11],
        [14.5, 14],
        [18, 7],
      ],
    },
  ],
  profile: [
    {
      kind: "stroke",
      points: [
        [12, 3.5],
        [16.5, 6],
        [16.5, 10.5],
        [12, 13],
        [7.5, 10.5],
        [7.5, 6],
      ],
    },
    {
      kind: "stroke",
      points: [
        [5, 20.5],
        [5, 18],
        [8.5, 15],
        [15.5, 15],
        [19, 18],
        [19, 20.5],
      ],
    },
  ],
};

await mkdir(target, { recursive: true });

for (const [name, shapes] of Object.entries(ICONS)) {
  for (const scale of SCALES) {
    const suffix = scale === 1 ? "" : `@${scale}x`;

    await writeFile(
      resolve(target, `${name}${suffix}.png`),
      renderIcon(shapes, BASE_SIZE * scale),
    );
  }
}

console.log(`The tab icons were written to ${target}.`);