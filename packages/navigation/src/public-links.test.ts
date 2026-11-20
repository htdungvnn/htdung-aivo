import { describe, expect, it } from "vitest";

import { AIVO_WEB_URL, inviteLink, shareLink } from "./public-links";

describe("inviteLink", () => {
  it("carries the invite code to the public home page", () => {
    const url = new URL(inviteLink("ABCD2345"));

    expect(url.origin).toBe(AIVO_WEB_URL);
    expect(url.pathname).toBe("/");
    expect(url.searchParams.get("ref")).toBe("ABCD2345");
    expect(url.searchParams.get("utm_medium")).toBe("referral");
  });
});

describe("shareLink", () => {
  it("leads to the public home page of AIVO", () => {
    const url = new URL(shareLink("streak"));

    expect(url.origin).toBe(AIVO_WEB_URL);
    expect(url.pathname).toBe("/");
  });

  it("names the surface it was shared from and nothing about the user", () => {
    const url = new URL(shareLink("streak"));

    expect(Object.fromEntries(url.searchParams)).toEqual({
      utm_source: "share",
      utm_medium: "streak",
    });
  });
});
