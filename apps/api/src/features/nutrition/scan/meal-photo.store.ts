/**
 * The storage of the photos of the meals.
 *
 * The bytes of a photo live in R2, never in D1: they are health data, they
 * are large, and they are deleted after a month by the lifecycle rule of the
 * bucket. D1 keeps only the key of the object, so the diary and the reports
 * never break when the object is gone.
 *
 * The bucket has no public domain, so a photo is only ever served by the API,
 * which checks the session and the ownership of the meal.
 */

/**
 * The photo store the nutrition domain depends on.
 *
 * The domain never talks to R2 directly: it asks the store, so the tests can
 * replace the bucket with an in-memory one.
 */
export interface MealPhotoStore {
  /**
   * Store the photo of a meal.
   *
   * @returns The key of the stored object.
   */
  put(input: {
    userId: string;
    mealId: string;
    bytes: Uint8Array;
    mediaType: string;
  }): Promise<string>;

  /**
   * Read the photo of a meal.
   *
   * The key comes from the database, so the store never lists the bucket.
   *
   * @returns The bytes and the media type of the photo, or `null` when the
   * meal has no photo or when the object was already deleted.
   */
  get(input: {
    userId: string;
    key: string;
  }): Promise<{ bytes: Uint8Array; mediaType: string } | null>;
}

/**
 * The extension of a media type.
 *
 * The key of the object ends with it, so an object can be identified without
 * reading it.
 */
function extensionOf(mediaType: string): string {
  switch (mediaType.toLowerCase()) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/heic":
      return "heic";
    case "image/jpeg":
    case "image/jpg":
    default:
      return "jpg";
  }
}

/**
 * The key of the photo of a meal.
 *
 * The key holds the owner of the photo, so a key never leaks the identity of
 * a user to another user, and the objects of a user can be listed or deleted
 * in one prefix.
 */
export function buildPhotoKey(
  userId: string,
  mealId: string,
  mediaType: string,
): string {
  return `meals/${userId}/${mealId}.${extensionOf(mediaType)}`;
}

/**
 * The photo store backed by R2.
 */
export class R2MealPhotoStore implements MealPhotoStore {
  constructor(private readonly bucket: R2Bucket) {}

  async put(input: {
    userId: string;
    mealId: string;
    bytes: Uint8Array;
    mediaType: string;
  }): Promise<string> {
    const key = buildPhotoKey(input.userId, input.mealId, input.mediaType);

    await this.bucket.put(key, input.bytes, {
      httpMetadata: { contentType: input.mediaType },
    });

    return key;
  }

  async get(input: {
    userId: string;
    key: string;
  }): Promise<{ bytes: Uint8Array; mediaType: string } | null> {
    // The key of a photo always starts with the prefix of its owner, so a
    // key of another user is never read, whatever the caller sends.
    if (!input.key.startsWith(`meals/${input.userId}/`)) {
      return null;
    }

    const body = await this.bucket.get(input.key);
    if (!body) {
      return null;
    }

    return {
      bytes: new Uint8Array(await body.arrayBuffer()),
      mediaType: body.httpMetadata?.contentType ?? "image/jpeg",
    };
  }
}
