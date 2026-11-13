import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

/**
 * The preparation of a food photo.
 *
 * The photo is a piece of user data that can contain a face, an address or the
 * location of the user's home. AIVO therefore re-encodes the photo before it
 * is sent: the EXIF block, and with it the location, is dropped, the image is
 * downsampled and it is compressed. The full-resolution camera image never
 * leaves the device.
 */

/** The longest edge of the photo that is sent to the server. */
const MAX_EDGE = 1024;

/** The compression quality of the photo that is sent to the server. */
const QUALITY = 0.7;

/**
 * Prepare a photo for the analysis.
 *
 * @param uri The URI of the photo the picker returned.
 * @returns The URI of the prepared photo and the body of the upload.
 */
export async function prepareFoodPhoto(uri: string): Promise<{
  uri: string;
  width: number;
  height: number;
  blob: Blob;
}> {
  // The photo is decoded at a reduced size, so the full-resolution image is
  // never held in memory.
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: MAX_EDGE,
    maxHeight: MAX_EDGE,
  });

  const rendered = await context.renderAsync();

  // Saving re-encodes the image, which drops the EXIF block that could hold
  // the location of the user.
  const saved = await rendered.saveAsync({
    compress: QUALITY,
    format: SaveFormat.JPEG,
  });

  const response = await fetch(saved.uri);
  const blob = await response.blob();

  return {
    uri: saved.uri,
    width: rendered.width,
    height: rendered.height,
    blob,
  };
}
