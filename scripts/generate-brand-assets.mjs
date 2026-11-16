#!/usr/bin/env node
/**
 * Generate the AIVO app assets from the brand mark.
 *
 * The app icon, the splash icon, the adaptive icons and the favicons are
 * all the same mark: the rising arc of the interface. The geometry comes
 * from `@aivo/theme`, the same source the Web app and the Mobile app draw
 * the mark from, so the icon of the home screen is the logo of the product
 * and never drifts away from it.
 *
 * The script has no third-party dependency: it renders the mark itself and
 * writes the PNG with the compression of Node, so the assets never depend on
 * a rasterizer being installed.
 *
 * Usage:
 *
 *     node scripts/generate-brand-assets.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { AIVO_MARK_PATH, AIVO_MARK_SIZE } from "../packages/theme/src/mark.ts";
import { encodePng } from "../packages/theme/src/png.ts";
import { renderMark } from "../packages/theme/src/mark-render.ts";

const here = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(here, "..");

const MOBILE_IMAGES = resolve(workspace, "apps/mobile/assets/images");
const WEB_APP = resolve(workspace, "apps/web/app");

/**
 * The navy of the mark, the `brandDeep` token of the palette.
 */
const NAVY = [12, 33, 54];

/**
 * The green of the mark, the `mark` token of the palette.
 */
const GREEN = [24, 252, 3];

/**
 * The white of a light icon.
 */
const WHITE = [255, 255, 255];

/**
 * The grey of a tinted icon: the system recolors the tinted variant itself.
 */
const TINTED = [51, 51, 51];

/**
 * Render the mark and write it as a PNG.
 *
 * @param path The path of the file to write.
 * @param size The size of the image, in pixels.
 * @param ratio The share of the image the mark covers.
 * @param color The color of the mark.
 * @param background The color behind the mark, or `null` for a transparent
 * image.
 */
async function writeMark(
  path,
  size,
  ratio,
  color,
  background,
) {
  const pixels = renderMark({
    path: AIVO_MARK_PATH,
    viewBox: AIVO_MARK_SIZE,
    size,
    ratio,
    color,
    background: background ?? null,
  });

  await writeFile(path, encodePng(size, size, pixels));

  console.log(`wrote ${path.slice(workspace.length + 1)}`);
}

// The app icon: the mark on the navy field, full bleed.
await writeMark(resolve(MOBILE_IMAGES, "icon.png"), 1024, 0.62, GREEN, NAVY);

// The splash icon: the mark alone. The splash screen paints the navy.
await writeMark(resolve(MOBILE_IMAGES, "splash-icon.png"), 512, 0.78, GREEN, null);

// The Android adaptive icon. The foreground keeps the mark inside the safe
// zone so no launcher mask can clip it.
await writeMark(
  resolve(MOBILE_IMAGES, "android-icon-foreground.png"),
  1024,
  0.48,
  GREEN,
  null,
);

await writeMark(
  resolve(MOBILE_IMAGES, "android-icon-background.png"),
  1024,
  1,
  NAVY,
  NAVY,
);

await writeMark(
  resolve(MOBILE_IMAGES, "android-icon-monochrome.png"),
  1024,
  0.48,
  WHITE,
  null,
);

// The favicon of the mobile web target.
await writeMark(resolve(MOBILE_IMAGES, "favicon.png"), 48, 0.72, GREEN, NAVY);

// The icons of the web app.
await writeMark(resolve(WEB_APP, "icon.png"), 512, 0.62, GREEN, NAVY);
await writeMark(resolve(WEB_APP, "apple-icon.png"), 180, 0.66, GREEN, NAVY);

// The iOS icon variants. The system asks for a light, a dark and a tinted
// variant, so the mark has to survive every one of them.
//
// The light variant keeps the navy field: the green of the mark is a bright
// lime, so a white field would swallow it. The tinted variant is recolored
// by the system, so it only needs a field and a silhouette.
await writeMark(resolve(MOBILE_IMAGES, "ios-icon-dark.png"), 1024, 0.62, GREEN, NAVY);
await writeMark(resolve(MOBILE_IMAGES, "ios-icon-light.png"), 1024, 0.62, GREEN, NAVY);
await writeMark(
  resolve(MOBILE_IMAGES, "ios-icon-tinted.png"),
  1024,
  0.62,
  TINTED,
  WHITE,
);

await mkdir(resolve(MOBILE_IMAGES, "tabIcons"), { recursive: true });

console.log("The AIVO assets were written.");
