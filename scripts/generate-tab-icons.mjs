#!/usr/bin/env node
/**
 * Generate the tab icons of AIVO.
 *
 * The browser tab, the Apple touch icon and the icon of the web manifest
 * all show the same badge of the landing page with the geometric "A" glyph
 * inside it, so the tab of the browser and the navbar of the landing page
 * carry the same logo.
 *
 * The geometry comes from `@aivo/theme`, the same source the Web app and
 * the Mobile app draw the mark from, so the icon of the tab is the logo of
 * the product and never drifts away from it.
 *
 * The script has no third-party dependency: it renders the badge itself and
 * writes the PNG with the compression of Node, so the assets never depend on
 * a rasterizer being installed.
 *
 * Usage:
 *
 *     node scripts/generate-tab-icons.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import { register } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The packages of AIVO import each other without the extension of the file,
// so the hook resolves them for Node.
register("./lib/typescript-resolver.mjs", import.meta.url);

const {
  AIVO_LANDING_MARK_COUNTER,
  AIVO_LANDING_MARK_PATH,
  AIVO_LANDING_MARK_RADIUS,
  AIVO_LANDING_MARK_SIZE,
} = await import("../packages/theme/src/landing-mark.ts");
const { encodeIco } = await import("../packages/theme/src/ico.ts");
const { encodePng } = await import("../packages/theme/src/png.ts");
const { renderTabIcon } = await import("../packages/theme/src/tab-icon.ts");

const here = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(here, "..");

const WEB_APP = resolve(workspace, "apps/web/app");
const WEB_PUBLIC = resolve(workspace, "apps/web/public");
const MOBILE_IMAGES = resolve(workspace, "apps/mobile/assets/images");

/**
 * The sizes of the favicon.
 *
 * The browser asks for the tab icon in a few sizes and picks the one that
 * fits the tab. Every one of them is written, so the tab never shows a
 * blurry version of the logo.
 */
const FAVICON_SIZES = [16, 32, 48];

/**
 * The size of the icon of the web app.
 *
 * It is the largest size a browser is asked for, and the source of every
 * other size.
 */
const ICON_SIZE = 512;

/**
 * The size of the Apple touch icon.
 *
 * It is the size the system of an Apple device asks for.
 */
const APPLE_ICON_SIZE = 180;

/**
 * The size of the favicon of the mobile web target.
 */
const MOBILE_FAVICON_SIZE = 48;

/**
 * The colors of the badge.
 *
 * They are the tokens of the landing palette: the solid green of the badge,
 * the light green of the gradient of the glyph and the deep green of the
 * field.
 */
const MINT_500 = "#10B981";
const MINT_300 = "#6EE7B7";
const FOREST_900 = "#05130D";

/**
 * Write an image of the tab icon.
 *
 * @param path The path of the file to write.
 * @param size The size of the image, in pixels.
 */
async function writeIcon(path, size) {
  const pixels = renderTabIcon({ size });

  await writeFile(path, encodePng(size, size, pixels));

  console.log(`wrote ${path.slice(workspace.length + 1)}`);
}

/**
 * Write the scalable icon of the web app.
 *
 * A vector icon stays sharp at every size the browser asks for, so it is
 * the icon the browser prefers when it can use one.
 *
 * @param path The path of the file to write.
 */
async function writeSvg(path) {
  const [width, height] = AIVO_LANDING_MARK_SIZE;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill="none">`,
    "  <defs>",
    `    <linearGradient id="aivo-tab-mark" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `      <stop offset="0%" stop-color="${MINT_300}" />`,
    `      <stop offset="100%" stop-color="${MINT_500}" />`,
    "    </linearGradient>",
    "  </defs>",
    `  <rect width="${width}" height="${height}" rx="${AIVO_LANDING_MARK_RADIUS}" fill="${MINT_500}" fill-opacity="0.12" stroke="${MINT_500}" stroke-opacity="0.4" stroke-width="1.5" />`,
    `  <path d="${AIVO_LANDING_MARK_PATH}" fill="url(#aivo-tab-mark)" />`,
    `  <path d="${AIVO_LANDING_MARK_COUNTER}" fill="${FOREST_900}" />`,
    "</svg>",
    "",
  ].join("\n");

  await writeFile(path, svg, "utf8");

  console.log(`wrote ${path.slice(workspace.length + 1)}`);
}

// The icon of the web app, the one every browser tab asks for.
await writeIcon(resolve(WEB_APP, "icon.png"), ICON_SIZE);

// The Apple touch icon, the one the system of an Apple device asks for.
await writeIcon(resolve(WEB_APP, "apple-icon.png"), APPLE_ICON_SIZE);

// The vector icon of the web app.
await writeSvg(resolve(WEB_APP, "icon.svg"));

// The favicon of the web app, the one a browser asks for before anything
// else.
{
  const images = [];
  const sizes = [];

  for (const size of FAVICON_SIZES) {
    const pixels = renderTabIcon({ size });

    images.push(encodePng(size, size, pixels));
    sizes.push(size);
  }

  await writeFile(resolve(WEB_APP, "favicon.ico"), encodeIco(images, sizes));

  console.log("wrote apps/web/app/favicon.ico");
}

// The favicon of the mobile web target, the tab of the browser when the
// app runs on the web.
await writeIcon(resolve(MOBILE_IMAGES, "favicon.png"), MOBILE_FAVICON_SIZE);

// The icon of the web manifest, the icon of an installed application.
await mkdir(resolve(WEB_PUBLIC, "icons"), { recursive: true });

for (const size of [192, 512]) {
  await writeIcon(resolve(WEB_PUBLIC, "icons", `aivo-${size}.png`), size);
}

console.log("The AIVO tab icons were written.");
