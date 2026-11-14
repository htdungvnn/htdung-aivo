/**
 * A tiny PNG writer.
 *
 * The tab icons of the app are template images: the tab bar recolours them
 * with its own colour. They are drawn here as shapes and written as PNG, so
 * the assets never depend on a rasterizer being installed.
 */
import { deflateSync } from "node:zlib";

/**
 * The base size of a tab icon, in pixels.
 *
 * The tab bar of the platform renders a tab icon at 24 points, so the icon is
 * drawn at that size and shipped at the three scales of the platform.
 */
export const SIZE = 24;

/**
 * The coordinate space every icon is drawn in.
 *
 * The icons are drawn in a 24 × 24 grid, like the icons of the icon set of
 * the platform, and scaled up to the size of the image.
 */
export const GRID = 24;

/**
 * The stroke width of the shapes, in the units of the grid.
 */
export const STROKE = 2;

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
 * The distance of a point to the border of a polygon.
 */
function distanceToPolygon(px, py, points) {
  let distance = Number.POSITIVE_INFINITY;

  for (let index = 1; index < points.length; index += 1) {
    distance = Math.min(
      distance,
      distanceToSegment(
        px,
        py,
        points[index - 1][0],
        points[index - 1][1],
        points[index][0],
        points[index][1],
      ),
    );
  }

  const last = points[points.length - 1];
  const first = points[0];

  return Math.min(
    distance,
    distanceToSegment(px, py, last[0], last[1], first[0], first[1]),
  );
}

/**
 * Check whether a point is inside a polygon.
 */
function isInsidePolygon(px, py, points) {
  let inside = false;

  for (let index = 0, j = points.length - 1; index < points.length; j = index++) {
    const xi = points[index][0];
    const yi = points[index][1];
    const xj = points[j][0];
    const yj = points[j][1];

    const intersects =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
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
 * Build the PNG of an icon.
 *
 * @param shapes The shapes of the icon. A shape is a polyline that is
 * stroked, or a polygon that is filled.
 * @param size The size of the image, in pixels.
 */
export function renderIcon(shapes, size = SIZE) {
  const scale = size / GRID;
  const half = (STROKE * scale) / 2;

  const rows = [];

  for (let y = 0; y < size; y += 1) {
    const row = Buffer.alloc(1 + size * 4);

    row[0] = 0;

    for (let x = 0; x < size; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;

      let covered = false;

      for (const shape of shapes) {
        if (shape.kind === "fill") {
          if (isInsidePolygon(px, py, shape.points)) {
            covered = true;

            break;
          }

          continue;
        }

        if (distanceToPolygon(px, py, shape.points) <= half) {
          covered = true;

          break;
        }
      }

      const offset = 1 + x * 4;

      row[offset] = 255;
      row[offset + 1] = 255;
      row[offset + 2] = 255;
      row[offset + 3] = covered ? 255 : 0;
    }

    rows.push(row);
  }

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
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}