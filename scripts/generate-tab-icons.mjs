#!/usr/bin/env node
/**
 * Generate the tab icons of AIVO.
 *
 * The browser tab, the Apple touch icon and the icon of the web manifest
 * all show the same badge of the brand with the geometric mark inside it, so
 * the tab of the browser and the navbar of the landing page carry the same
 * logo.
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

const { AIVO_BADGE_RADIUS, AIVO_BADGE_STROKE, AIVO_MARK_PATH, AIVO_MARK_SIZE } =
  await import("../packages/theme/src/mark.ts");
const { parseHex, renderBrandLockup } = await import(
  "../packages/theme/src/brand-mark-render.ts"
);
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
 * They are the tokens of the landing palette: the orange of the badge, the
 * light orange of the gradient of the mark and the neutral dark of the
 * field.
 */
const EMBER_500 = "#EA580C";
const EMBER_300 = "#FB923C";

/**
 * The deep green of the field of the product.
 *
 * It is the field the badge of the app icon sits on.
 */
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
  const [width, height] = AIVO_MARK_SIZE;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill="none">`,
    "  <defs>",
    `    <linearGradient id="aivo-tab-mark" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `      <stop offset="0%" stop-color="${EMBER_300}" />`,
    `      <stop offset="100%" stop-color="${EMBER_500}" />`,
    "    </linearGradient>",
    "  </defs>",
    `  <rect width="${width}" height="${height}" rx="${AIVO_BADGE_RADIUS}" fill="${EMBER_500}" fill-opacity="0.12" stroke="${EMBER_500}" stroke-opacity="0.4" stroke-width="${AIVO_BADGE_STROKE}" />`,
    `  <path d="${AIVO_MARK_PATH}" fill="url(#aivo-tab-mark)" />`,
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
// app runs on the web. It carries the accent of the product, because it is
// the icon of the app and not the icon of the landing page.
await writeFile(
  resolve(MOBILE_IMAGES, "favicon.png"),
  encodePng(
    MOBILE_FAVICON_SIZE,
    MOBILE_FAVICON_SIZE,
    renderBrandLockup({
      size: MOBILE_FAVICON_SIZE,
      background: parseHex(FOREST_900),
    }),
  ),
);

console.log("wrote apps/mobile/assets/images/favicon.png");

// The icon of the web manifest, the icon of an installed application.
await mkdir(resolve(WEB_PUBLIC, "icons"), { recursive: true });

for (const size of [192, 512]) {
  await writeIcon(resolve(WEB_PUBLIC, "icons", `aivo-${size}.png`), size);
}

console.log("The AIVO tab icons were written.");
