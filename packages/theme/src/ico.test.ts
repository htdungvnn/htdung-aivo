import { describe, expect, it } from "vitest";

import { encodeIco } from "./ico";
import { encodePng } from "./png";

/**
 * The favicon of the web app.
 *
 * The browser asks for `/favicon.ico` before anything else, so the file has
 * to be a real ICO: a header, a directory and one image per size.
 */
describe("the favicon of the web app", () => {
  it("writes the header of the format", () => {
    const image = encodePng(16, 16, new Uint8Array(16 * 16 * 4));

    const icon = encodeIco([image], [16]);

    // The reserved field is zero and the type is one.
    expect(icon.readUInt16LE(0)).toBe(0);
    expect(icon.readUInt16LE(2)).toBe(1);

    // The number of images of the icon.
    expect(icon.readUInt16LE(4)).toBe(1);
  });

  it("writes one entry per size", () => {
    const image = encodePng(16, 16, new Uint8Array(16 * 16 * 4));

    const icon = encodeIco([image, image], [16, 32]);

    expect(icon.readUInt16LE(4)).toBe(2);

    // The first entry of the directory.
    expect(icon.readUInt8(6)).toBe(16);
    expect(icon.readUInt8(7)).toBe(16);

    // The second one.
    expect(icon.readUInt8(22)).toBe(32);
    expect(icon.readUInt8(23)).toBe(32);
  });

  it("writes the size and the place of every image", () => {
    const first = encodePng(16, 16, new Uint8Array(16 * 16 * 4));
    const second = encodePng(32, 32, new Uint8Array(32 * 32 * 4));

    const icon = encodeIco([first, second], [16, 32]);

    // The size of the first image, in bytes.
    expect(icon.readUInt32LE(14)).toBe(first.length);

    // The first image starts after the header and the directory.
    expect(icon.readUInt32LE(18)).toBe(6 + 2 * 16);

    // The size of the second image.
    expect(icon.readUInt32LE(30)).toBe(second.length);

    // The second one starts after the first one.
    expect(icon.readUInt32LE(34)).toBe(6 + 2 * 16 + first.length);

    // And the file holds every image.
    expect(icon.length).toBe(6 + 2 * 16 + first.length + second.length);
  });

  it("writes a size of 256 as zero", () => {
    const image = encodePng(256, 256, new Uint8Array(256 * 256 * 4));

    const icon = encodeIco([image], [256]);

    // The field of the size holds a byte, so 256 is written as zero.
    expect(icon.readUInt8(6)).toBe(0);
    expect(icon.readUInt8(7)).toBe(0);
  });

  it("refuses an icon without an image", () => {
    expect(() => encodeIco([], [])).toThrow();
  });

  it("refuses an image without a size", () => {
    const image = encodePng(16, 16, new Uint8Array(16 * 16 * 4));

    expect(() => encodeIco([image], [])).toThrow();
  });
});
