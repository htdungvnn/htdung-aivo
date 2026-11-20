import { REFERRAL_PARAM } from "@aivo/navigation";

/**
 * The invite code a visitor arrived with.
 *
 * A friend opens the invite link on the home page, then signs in and goes
 * through the onboarding, which can take several pages and an OAuth round
 * trip. The code is kept in the storage of the browser until the onboarding
 * starts the trial, and is then redeemed once. It is not a secret: it only
 * names who invited the visitor.
 */

const STORAGE_KEY = "aivo.referralCode";

/** An invite code: eight letters and digits. */
const CODE_PATTERN = /^[A-Z0-9]{8}$/;

/** The code in its canonical form, or `null` when it is not a code. */
export function normalizeReferralCode(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const code = value.trim().toUpperCase();

  return CODE_PATTERN.test(code) ? code : null;
}

/** Keep the invite code of the current address, when it has one. */
export function captureReferralCode(search: string): void {
  const code = normalizeReferralCode(
    new URLSearchParams(search).get(REFERRAL_PARAM),
  );

  if (code === null) {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // A browser without storage simply loses the code.
  }
}

/** The invite code that was kept, if any. */
export function readReferralCode(): string | null {
  try {
    return normalizeReferralCode(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Forget the invite code, once it was redeemed or refused. */
export function clearReferralCode(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to forget.
  }
}
