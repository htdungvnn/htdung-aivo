/**
 * A minimal PNG encoder.
 *
 * The brand assets are written by the script that generates them, so the
 * encoder has to live somewhere the script can reach. It has no third-party
 * dependency: it writes the chunks of the PNG specification and compresses
 * the pixels with the compression of Node.
 */
import { deflateSync } from "node:zlib";

/**
 * The CRC of a chunk, as the PNG specification defines it.
 */
function crc32(buffer: Buffer) {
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
function chunk(type: string, data: Buffer) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);

  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);

  return Buffer.concat([length, body, crc]);
}

/**
 * Encode the pixels of an image as a PNG.
 *
 * The pixels are RGBA, so the image keeps the transparency of the mark when
 * it is drawn on a transparent canvas.
 *
 * @param width The width of the image, in pixels.
 * @param height The height of the image, in pixels.
 * @param pixels The pixels of the image, as RGBA bytes.
 */
export function encodePng(
  width: number,
  height: number,
  pixels: Uint8Array,
): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // The bit depth.
  header[9] = 6; // The colour type: RGBA.
  header[10] = 0; // The compression.
  header[11] = 0; // The filter.
  header[12] = 0; // The interlace.

  // Every scanline is prefixed with the filter type `0`, so the image is
  // stored without a filter.
  const raw = Buffer.alloc(height * (1 + width * 4));

  for (let row = 0; row < height; row += 1) {
    const start = row * (1 + width * 4);

    raw[start] = 0;
    raw.set(
      pixels.subarray(row * width * 4, (row + 1) * width * 4),
      start + 1,
    );
  }

  return Buffer.concat([
    signature,
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
