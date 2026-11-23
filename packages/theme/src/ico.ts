/**
 * A minimal ICO encoder.
 *
 * The browser tab of a site is asked for `/favicon.ico` before anything else,
 * so the icon of the tab has to be an ICO file. The encoder writes the
 * header and the directory of the format, and stores every size as a PNG,
 * which every browser that is still in use understands.
 */

/**
 * The header of an ICO file, as the format defines it.
 */
const HEADER_SIZE = 6;

/**
 * The size of one entry of the directory of an ICO file.
 */
const ENTRY_SIZE = 16;

/**
 * Encode several PNG images as one ICO file.
 *
 * @param images The images of the icon, as PNG buffers.
 * @param sizes The size of every image, in pixels.
 */
export function encodeIco(images: Buffer[], sizes: number[]): Buffer {
  if (images.length !== sizes.length) {
    throw new Error("Every image of an icon needs its own size.");
  }

  if (images.length === 0) {
    throw new Error("An icon needs at least one image.");
  }

  const header = Buffer.alloc(HEADER_SIZE);

  // The reserved field is always zero and the type is always one, the icon.
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);

  // The number of images of the icon.
  header.writeUInt16LE(images.length, 4);

  const directory = Buffer.alloc(images.length * ENTRY_SIZE);

  // The images follow the header and the directory.
  let offset = HEADER_SIZE + directory.length;

  images.forEach((image, index) => {
    const entry = index * ENTRY_SIZE;

    const size = sizes[index] ?? 0;

    // A size of 256 is written as zero, because the field holds a byte.
    directory.writeUInt8(size >= 256 ? 0 : size, entry);
    directory.writeUInt8(size >= 256 ? 0 : size, entry + 1);

    // The color palette is empty and the reserved field is zero.
    directory.writeUInt8(0, entry + 2);
    directory.writeUInt8(0, entry + 3);

    // The number of color planes of a PNG image is always one.
    directory.writeUInt16LE(1, entry + 4);

    // The number of bits of a pixel of a PNG image is always thirty two.
    directory.writeUInt16LE(32, entry + 6);

    // The size of the image, in bytes.
    directory.writeUInt32LE(image.length, entry + 8);

    // Where the image starts in the file.
    directory.writeUInt32LE(offset, entry + 12);

    offset += image.length;
  });

  return Buffer.concat([header, directory, ...images]);
}
