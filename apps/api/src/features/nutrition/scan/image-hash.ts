/**
 * The hashing of an uploaded food image.
 *
 * The hash is the deduplication key of a scan: the same photo always produces
 * the same hash, so a repeated upload reuses the existing analysis instead of
 * paying for a second inference.
 *
 * The hash is computed over the bytes of the image, so it never depends on the
 * metadata that a phone camera adds.
 */

/**
 * Strip the data URI prefix of a base64 image.
 *
 * @returns The raw base64 payload, or the input when it is not a data URI.
 */
export function stripDataUri(value: string): string {
  const match = /^data:[^;,]*;base64,(.*)$/s.exec(value);
  return match?.[1] ?? value;
}

/**
 * Build a base64 data URI from the bytes of an image.
 *
 * The data URI is the shape the Workers AI binding expects, and it keeps the
 * media type attached to the payload so the model never has to guess it.
 */
export function toDataUri(bytes: Uint8Array, mediaType: string): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return `data:${mediaType};base64,${btoa(binary)}`;
}

/**
 * The SHA-256 hash of an image, as a hex string.
 *
 * @throws When the payload is not valid base64.
 */
export async function hashImage(imageBase64: string): Promise<string> {
  const payload = stripDataUri(imageBase64);
  const binary = atob(payload);

  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * The size of an image, in bytes.
 *
 * The length of the base64 payload is enough to know whether the image is
 * within the limit, and it avoids decoding a large image just to measure it.
 */
export function imageByteLength(imageBase64: string): number {
  const payload = stripDataUri(imageBase64);
  return Math.floor((payload.length * 3) / 4);
}
