import { describe, expect, it } from "vitest";

import { formatPrice, planLabel } from "./view-model";

describe("formatPrice", () => {
  it("writes a price the way a Vietnamese price is read", () => {
    expect(formatPrice(79000)).toBe("79.000đ");
  });

  it("writes a price without a currency", () => {
    expect(formatPrice(0)).toBe("0đ");
  });

  it("writes a price of one million", () => {
    expect(formatPrice(1490000)).toBe("1.490.000đ");
  });
});

describe("planLabel", () => {
  it("names the three plans", () => {
    expect(planLabel("FREE")).toBe("AIVO Free");
    expect(planLabel("PLUS")).toBe("AIVO Plus");
    expect(planLabel("PRO")).toBe("AIVO Pro");
  });
});
