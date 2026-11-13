/**
 * Cryptographic helpers used by the authentication domain.
 *
 * All functions use WebCrypto so they run unchanged on Cloudflare Workers.
 */

const encoder = new TextEncoder();

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hmac(secret: string, message: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return crypto.subtle.sign("HMAC", key, encoder.encode(message));
}

/**
 * Hash an OTP code together with the email it belongs to.
 *
 * The email is part of the message so that the same code cannot be reused for
 * a different address.
 */
export async function hashOtp(
  secret: string,
  email: string,
  code: string,
): Promise<string> {
  return toHex(await hmac(secret, `otp:${email}:${code}`));
}

/**
 * Hash a session token, an OAuth state or an exchange code.
 */
export async function hashToken(
  secret: string,
  token: string,
): Promise<string> {
  return toHex(await hmac(secret, `token:${token}`));
}

/**
 * Generate a cryptographically random, URL safe token.
 */
export function generateToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

/**
 * Generate a cryptographically secure 6 digit OTP.
 */
export function generateOtp(length = 6): string {
  const max = 10 ** length;
  // Rejection sampling keeps the distribution uniform.
  const limit = Math.floor(0xffffffff / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0] ?? 0;
  } while (value >= limit);
  return String(value % max).padStart(length, "0");
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  const base64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(binary, "binary").toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Compare two strings in constant time.
 *
 * Returns false when the inputs have different lengths, which also prevents
 * leaking the length of the expected value.
 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) {
    mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return mismatch === 0;
}
