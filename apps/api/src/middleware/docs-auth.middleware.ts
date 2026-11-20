import type { MiddlewareHandler } from "hono";

import { timingSafeEqual } from "../features/auth/crypto";

/**
 * The password of the API reference.
 *
 * `/docs` and `/openapi.json` describe every route of the API, so they are
 * not public. The browser asks for the password with HTTP Basic
 * authentication; the user name is ignored.
 *
 * The password is the Worker secret `DOCS_PASSWORD`. Without it, or with a
 * password shorter than `MIN_PASSWORD_LENGTH`, the reference answers 404: a
 * missing secret never opens the reference to everyone.
 */

const MIN_PASSWORD_LENGTH = 12;
// The challenge carries no `charset` parameter: with `charset="UTF-8"`
// Chrome refused to answer the challenge (ERR_INVALID_AUTH_CREDENTIALS) and
// never sent the password the user typed.
const REALM = 'Basic realm="AIVO API reference"';

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );

  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

/** The password of a `Basic` authorization header, or `null`. */
function passwordOf(header: string | undefined): string | null {
  const match = /^Basic\s+([A-Za-z0-9+/=]+)$/i.exec(header?.trim() ?? "");
  if (!match?.[1]) {
    return null;
  }

  try {
    const bytes = Uint8Array.from(atob(match[1]), (c) => c.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    const separator = decoded.indexOf(":");

    return separator === -1 ? null : decoded.slice(separator + 1);
  } catch {
    return null;
  }
}

/**
 * True when the header carries the password of the reference.
 *
 * Both values are hashed before the comparison, so the comparison takes the
 * same time whatever the length of the password that was sent.
 */
async function isAllowed(
  header: string | undefined,
  expected: string,
): Promise<boolean> {
  const sent = passwordOf(header);
  if (sent === null) {
    return false;
  }

  const [sentHash, expectedHash] = await Promise.all([
    sha256(sent),
    sha256(expected),
  ]);

  return timingSafeEqual(sentHash, expectedHash);
}

export function requireDocsPassword(): MiddlewareHandler {
  return async (c, next) => {
    const env = (c.env ?? {}) as Record<string, unknown>;
    const expected =
      typeof env["DOCS_PASSWORD"] === "string" ? env["DOCS_PASSWORD"] : "";

    if (expected.length < MIN_PASSWORD_LENGTH) {
      return c.text("Not Found", 404);
    }

    if (!(await isAllowed(c.req.header("authorization"), expected))) {
      return c.text("Unauthorized", 401, {
        "www-authenticate": REALM,
        "cache-control": "no-store",
      });
    }

    await next();

    // A shared cache never keeps a page that needed the password.
    c.res.headers.set("cache-control", "private, no-store");
  };
}
