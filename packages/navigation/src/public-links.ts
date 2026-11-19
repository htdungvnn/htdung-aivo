/**
 * The public addresses of AIVO.
 *
 * A share from the app leads a friend to the public web page, never to a
 * private screen: the person who receives the link has no account yet.
 */

/** The production origin of the public web app. */
export const AIVO_WEB_URL = "https://web.aivo.website";

/** The surfaces a user can share AIVO from. */
export type ShareSource = "streak";

/**
 * The link a user shares.
 *
 * The link carries the surface it was shared from, so the sign-ups that come
 * from a share can be counted once the analytics are connected. It carries
 * nothing about the user.
 */
export function shareLink(source: ShareSource): string {
  const url = new URL("/", AIVO_WEB_URL);
  url.searchParams.set("utm_source", "share");
  url.searchParams.set("utm_medium", source);

  return url.toString();
}
