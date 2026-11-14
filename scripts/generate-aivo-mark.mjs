#!/usr/bin/env node
/**
 * Generate the AIVO mark as a template image for the tab bar.
 *
 * The mark is the icon of the Coach destination. The tab bar tints it with
 * its own colour, so the image carries the mark in white on a transparent
 * background: a template image on iOS and a tinted image on Android.
 *
 * The mark is the shape of the brand component of the web app: a rising arc
 * with a dot at each end. The script draws the arc and the dots itself and
 * writes the PNG with the compression of Node, so the asset never depends on
 * a rasterizer being installed.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const workspace = resolve(here, "..");

/**
 * The size of the generated image, in pixels.
 *
 * The mark is drawn in a 96 × 96 space and scaled to the size of the asset,
 * so it matches the other tab icons of the bar.
 */
const SIZE = 24;

/**
 * The scales the platform ships an asset at.
 */
const SCALES = [1, 2, 3];

/**
 * The stroke width of the arc, in pixels of the generated image.
 */
const STROKE = 10.4;

/**
 * The radius of the dots, in pixels of the generated image.
 */
const DOT = 8.4;

/**
 * The start of the arc.
 */
const START = { x: 22, y: 68 };

/**
 * The end of the arc.
 */
const END = { x: 78, y: 34.4 };

/**
 * The points of the arc, in the coordinate space of the generated image.
 *
 * The curve is the one of the brand component: it leaves the start, dips
 * slightly and then rises to the end.
 */
const CURVE = [
  { x: 22, y: 68 },
  { x: 33, y: 68 },
  { x: 38, y: 60 },
  { x: 44, y: 50 },
  { x: 50, y: 44 },
  { x: 58, y: 39 },
  { x: 66, y: 36 },
  { x: 78, y: 34.4 },
];

/**
 * The distance of a point to a line segment.
 */
function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) {
    return Math.hypot(px - ax, py - ay);
  }

  const t = Math.max(
    0,
    Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared),
  );

  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * The distance of a point to the arc.
 */
function distanceToArc(px, py, points) {
  let distance = Number.POSITIVE_INFINITY;

  for (let index = 1; index < points.length; index += 1) {
    distance = Math.min(
      distance,
      distanceToSegment(
        px,
        py,
        points[index - 1].x,
        points[index - 1].y,
        points[index].x,
        points[index].y,
      ),
    );
  }

  return distance;
}

/**
 * Build the raw scanlines of the image.
 *
 * Every scanline is prefixed with the filter type `0`, so the image is
 * stored without a filter.
 *
 * @param size The size of the image, in pixels.
 */
function buildScanlines(size) {
  const scale = size / 96;
  const half = (STROKE * scale) / 2;
  const dot = DOT * scale;

  const points = CURVE.map((point) => ({
    x: point.x * scale,
    y: point.y * scale,
  }));

  const start = { x: START.x * scale, y: START.y * scale };
  const end = { x: END.x * scale, y: END.y * scale };

  const rows = [];

  for (let y = 0; y < size; y += 1) {
    const row = Buffer.alloc(1 + size * 4);

    row[0] = 0;

    for (let x = 0; x < size; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;

      const onArc = distanceToArc(px, py, points) <= half;
      const onStartDot = Math.hypot(px - start.x, py - start.y) <= dot;
      const onEndDot = Math.hypot(px - end.x, py - end.y) <= dot;

      const offset = 1 + x * 4;

      // The mark is drawn in white. The tab bar recolours a template image,
      // so the colour of the pixels themselves does not matter.
      row[offset] = 255;
      row[offset + 1] = 255;
      row[offset + 2] = 255;
      row[offset + 3] = onArc || onStartDot || onEndDot ? 255 : 0;
    }

    rows.push(row);
  }

  return Buffer.concat(rows);
}

/**
 * The CRC of a chunk, as the PNG specification defines it.
 */
function crc32(buffer) {
  let crc = 0xffffffff;

  for (const byte of buffer) {
    crc ^= byte;

    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Build one chunk of the PNG.
 */
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);

  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);

  return Buffer.concat([length, body, crc]);
}

/**
 * Write the PNG of the mark.
 *
 * @param size The size of the image, in pixels.
 */
function renderMark(size) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // The bit depth.
  header[9] = 6; // The colour type: RGBA.
  header[10] = 0; // The compression.
  header[11] = 0; // The filter.
  header[12] = 0; // The interlace.

  return Buffer.concat([
    signature,
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(buildScanlines(size))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const directory = resolve(
  workspace,
  "apps/mobile/assets/images/tabIcons",
);

await mkdir(directory, { recursive: true });

// The mark ships at the same scales as the other tab icons, so the tab bar
// renders every icon of the bar at the same size.
for (const scale of SCALES) {
  const suffix = scale === 1 ? "" : `@${scale}x`;

  await writeFile(
    resolve(directory, `aivo-mark${suffix}.png`),
    renderMark(SIZE * scale),
  );
}

console.log(`The AIVO mark was written to ${directory}.`);