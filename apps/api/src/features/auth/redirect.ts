/**
 * Redirect destination validation.
 *
 * A client supplied redirect is never trusted. It must match an allowlist
 * entry exactly; otherwise the fallback destination is used.
 */

/**
 * Resolve a post-authentication redirect against an allowlist.
 *
 * @param raw The untrusted redirect destination.
 * @param allowlist The approved destinations.
 * @param fallback The destination to use when `raw` is not allowed.
 */
export function resolveRedirect(
  raw: string | null | undefined,
  allowlist: string[],
  fallback: string,
): string {
  if (!raw || raw.length === 0) {
    return fallback;
  }
  const normalized = raw.trim();
  return allowlist.includes(normalized) ? normalized : fallback;
}

/**
 * Resolve a redirect for a client that may use either the web or the mobile
 * allowlist.
 */
export function resolveRedirectForClient(
  raw: string | null | undefined,
  client: "web" | "mobile",
  allowlist: { web: string[]; mobile: string[] },
  fallback: string,
): string {
  const list = client === "mobile" ? allowlist.mobile : allowlist.web;
  return resolveRedirect(raw, list, fallback);
}
