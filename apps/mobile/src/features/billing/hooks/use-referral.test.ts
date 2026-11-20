import { describe, expect, it, vi } from "vitest";

import { parseReferralCode } from "./use-referral";

// `vi.mock` is hoisted above the imports, so the hook never reads a session.
vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({ getToken: async () => null }),
}));

describe("parseReferralCode", () => {
  it("reads a code in capitals, whatever the user typed", () => {
    expect(parseReferralCode(" abcd2345 ")).toBe("ABCD2345");
  });

  it("refuses a code of the wrong shape before calling the server", () => {
    expect(parseReferralCode("abc")).toBeNull();
    expect(parseReferralCode("ABCD-234")).toBeNull();
    expect(parseReferralCode("ABCD23456")).toBeNull();
  });
});
