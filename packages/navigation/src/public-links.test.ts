import { describe, expect, it } from "vitest";

import { AIVO_WEB_URL, shareLink } from "./public-links";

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
