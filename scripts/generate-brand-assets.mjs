#!/usr/bin/env node
/**
 * Generate the AIVO app assets from the brand mark.
 *
 * The app icon, the splash icon and the adaptive icons are all the same
 * badge of the brand with the geometric mark inside it. The geometry comes
 * from `@aivo/theme`, the same source the Web app and the Mobile app draw
 * the mark from, so the icon of the home screen is the logo of the product
 * and never drifts away from it.
 *
 * The icons of the browser tab are the same badge on the deep green field
 * of the landing page, and they are written by
 * `scripts/generate-tab-icons.mjs`.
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
import { register } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The packages of AIVO import each other without the extension of the file,
// so the hook resolves them for Node.
register("./lib/typescript-resolver.mjs", import.meta.url);

const { renderBrandLockup } = await import(
  "../packages/theme/src/brand-mark-render.ts"
);
const { encodePng } = await import("../packages/theme/src/png.ts");

const here = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(here, "..");

const MOBILE_IMAGES = resolve(workspace, "apps/mobile/assets/images");

/**
 * The deep green of the field of the landing page.
 *
 * It is the `forest-900` token of the landing palette, and it is the field
 * the badge of the brand sits on.
 */
const FOREST_900 = [5, 19, 13];

/**
 * The white of a light icon.
 */
const WHITE = [255, 255, 255];

/**
 * Render the badge of the brand and write it as a PNG.
 *
 * @param path The path of the file to write.
 * @param size The size of the image, in pixels.
 * @param ratio The share of the image the badge covers.
 * @param background The color behind the badge, or `null` for a transparent
 * image.
 */
async function writeBadge(path, size, ratio, background) {
  const pixels = renderBrandLockup({
    size,
    ratio,
    background: background ?? null,
  });

  await writeFile(path, encodePng(size, size, pixels));

  console.log(`wrote ${path.slice(workspace.length + 1)}`);
}

// The app icon: the badge of the brand on the deep green field, full bleed.
await writeBadge(resolve(MOBILE_IMAGES, "icon.png"), 1024, 1, FOREST_900);

// The splash icon: the badge alone, so the splash screen paints the field.
await writeBadge(resolve(MOBILE_IMAGES, "splash-icon.png"), 512, 1, null);

// The Android adaptive icon. The foreground keeps the badge inside the safe
// zone so no launcher mask can clip it.
await writeBadge(
  resolve(MOBILE_IMAGES, "android-icon-foreground.png"),
  1024,
  0.72,
  null,
);

await writeBadge(
  resolve(MOBILE_IMAGES, "android-icon-background.png"),
  1024,
  1,
  FOREST_900,
);

await writeBadge(
  resolve(MOBILE_IMAGES, "android-icon-monochrome.png"),
  1024,
  0.72,
  null,
);

// The favicon of the mobile web target shows the landing mark, so it is
// written by `scripts/generate-tab-icons.mjs` with the other icons of the
// browser tab.

// The iOS icon variants. The system asks for a light, a dark and a tinted
// variant, so the mark has to survive every one of them.
//
// The tinted variant is recolored by the system, so it only needs a field
// and a silhouette: the badge is drawn with the white of the paper and the
// mark with the ink of the system.
await writeBadge(
  resolve(MOBILE_IMAGES, "ios-icon-dark.png"),
  1024,
  1,
  FOREST_900,
);

await writeBadge(
  resolve(MOBILE_IMAGES, "ios-icon-light.png"),
  1024,
  1,
  FOREST_900,
);

await writeBadge(
  resolve(MOBILE_IMAGES, "ios-icon-tinted.png"),
  1024,
  1,
  WHITE,
);

await mkdir(resolve(MOBILE_IMAGES, "tabIcons"), { recursive: true });

console.log("The AIVO assets were written.");
