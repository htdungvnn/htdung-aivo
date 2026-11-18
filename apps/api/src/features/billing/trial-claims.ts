import type { TrialClaim } from "../../db/types";
import { hashToken } from "../auth/crypto";

/**
 * The claims of the trial.
 *
 * The trial of AIVO Pro is granted once per account, per OAuth identity,
 * per email and per phone number. A claim is a key derived from one of these
 * values; a key already owned by another user makes the user ineligible.
 *
 * The key is a HMAC of the normalized value, so the table of the claims
 * never holds an email or a phone number in clear.
 */

/** What is known about the identity of a user when the trial starts. */
export type TrialIdentity = {
  emails: (string | null)[];
  phones: (string | null)[];
  identities: { provider: string; providerUserId: string }[];
};

const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

/**
 * Normalize an email, so two spellings of one mailbox give one key.
 *
 * The case, the surrounding spaces and the `+tag` are ignored everywhere;
 * the dots of the local part are ignored for Gmail, which delivers
 * `a.n@gmail.com` and `an@gmail.com` to the same mailbox.
 *
 * @returns The normalized email, or `null` when the value is not an email.
 */
export function normalizeTrialEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  const at = email.lastIndexOf("@");

  if (at <= 0 || at === email.length - 1) {
    return null;
  }

  let local = email.slice(0, at).split("+")[0] ?? "";
  let domain = email.slice(at + 1);

  if (GMAIL_DOMAINS.has(domain)) {
    local = local.replaceAll(".", "");
    domain = "gmail.com";
  }

  return local.length > 0 ? `${local}@${domain}` : null;
}

/**
 * Normalize a phone number to its international form.
 *
 * A Vietnamese number written nationally (`0912…`) or without the plus
 * (`84912…`) becomes `+84912…`.
 *
 * @returns The normalized number, or `null` when it is too short.
 */
export function normalizeTrialPhone(value: string): string | null {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");

  if (digits.length < 8) {
    return null;
  }

  if (trimmed.startsWith("+")) {
    return `+${digits}`;
  }

  if (digits.startsWith("84") && digits.length >= 11) {
    return `+${digits}`;
  }

  if (digits.startsWith("0")) {
    return `+84${digits.slice(1)}`;
  }

  return `+${digits}`;
}

/**
 * Build the claims of the trial of a user.
 *
 * The account is always claimed. A value that cannot be normalized is
 * skipped, and a value given twice is claimed once.
 */
export async function buildTrialClaims(
  secret: string,
  userId: string,
  identity: TrialIdentity,
): Promise<TrialClaim[]> {
  const values: { kind: TrialClaim["kind"]; value: string }[] = [
    { kind: "ACCOUNT", value: userId },
  ];

  for (const entry of identity.identities) {
    values.push({
      kind: "IDENTITY",
      value: `${entry.provider}:${entry.providerUserId}`,
    });
  }

  for (const email of identity.emails) {
    const normalized = email ? normalizeTrialEmail(email) : null;

    if (normalized) {
      values.push({ kind: "EMAIL", value: normalized });
    }
  }

  for (const phone of identity.phones) {
    const normalized = phone ? normalizeTrialPhone(phone) : null;

    if (normalized) {
      values.push({ kind: "PHONE", value: normalized });
    }
  }

  const claims: TrialClaim[] = [];
  const seen = new Set<string>();

  for (const entry of values) {
    const key = await hashToken(secret, `trial:${entry.kind}:${entry.value}`);

    if (!seen.has(key)) {
      seen.add(key);
      claims.push({ key, kind: entry.kind });
    }
  }

  return claims;
}
