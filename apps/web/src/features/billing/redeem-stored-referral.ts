import { redeemReferral } from "./api";
import { clearReferralCode, readReferralCode } from "./referral-storage";

/**
 * Redeem the invite code the user arrived with, once.
 *
 * The call never throws: the code is a gift, so a refused or failed
 * redemption never blocks the flow that calls it. The code is forgotten
 * after one attempt, because the server answers the same way every time.
 *
 * @returns True when the code was redeemed.
 */
export async function redeemStoredReferral(): Promise<boolean> {
  const code = readReferralCode();

  if (code === null) {
    return false;
  }

  try {
    await redeemReferral(code);
    return true;
  } catch {
    return false;
  } finally {
    clearReferralCode();
  }
}
