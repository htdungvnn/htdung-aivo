import { describe, expect, it } from "vitest";

import {
  buildTrialClaims,
  normalizeTrialEmail,
  normalizeTrialPhone,
} from "./trial-claims";

describe("the normalization of a trial email", () => {
  it("ignores the case, the spaces and the +tag", () => {
    expect(normalizeTrialEmail("  An.Nguyen+trial@Example.com ")).toBe(
      "an.nguyen@example.com",
    );
  });

  it("ignores the dots of a Gmail address", () => {
    expect(normalizeTrialEmail("a.n.nguyen+1@googlemail.com")).toBe(
      "annguyen@gmail.com",
    );
  });

  it("refuses a value that is not an email", () => {
    expect(normalizeTrialEmail("not-an-email")).toBeNull();
    expect(normalizeTrialEmail("")).toBeNull();
  });
});

describe("the normalization of a trial phone", () => {
  it("brings a Vietnamese number to the international form", () => {
    expect(normalizeTrialPhone("0912 345 678")).toBe("+84912345678");
    expect(normalizeTrialPhone("84912345678")).toBe("+84912345678");
    expect(normalizeTrialPhone("+84 912-345-678")).toBe("+84912345678");
  });

  it("keeps an international number", () => {
    expect(normalizeTrialPhone("+1 (415) 555-0100")).toBe("+14155550100");
  });

  it("refuses a value that is too short", () => {
    expect(normalizeTrialPhone("12345")).toBeNull();
  });
});

describe("the claims of a trial", () => {
  it("claims the account, the identities, the emails and the phones", async () => {
    const claims = await buildTrialClaims("secret", "user-1", {
      emails: ["An@Example.com", "an+x@example.com", null],
      phones: ["0912345678"],
      identities: [{ provider: "google", providerUserId: "g-1" }],
    });

    expect(claims.map((claim) => claim.kind)).toEqual([
      "ACCOUNT",
      "IDENTITY",
      "EMAIL",
      "PHONE",
    ]);
    // The raw values are never part of a key.
    expect(claims.every((claim) => !claim.key.includes("example"))).toBe(true);
  });

  it("gives the same key to two spellings of one email", async () => {
    const first = await buildTrialClaims("secret", "user-1", {
      emails: ["an.nguyen@gmail.com"],
      phones: [],
      identities: [],
    });
    const second = await buildTrialClaims("secret", "user-2", {
      emails: ["AnNguyen+aivo@gmail.com"],
      phones: [],
      identities: [],
    });

    expect(first.find((claim) => claim.kind === "EMAIL")?.key).toBe(
      second.find((claim) => claim.kind === "EMAIL")?.key,
    );
    expect(first.find((claim) => claim.kind === "ACCOUNT")?.key).not.toBe(
      second.find((claim) => claim.kind === "ACCOUNT")?.key,
    );
  });
});
