import { describe, expect, it } from "vitest";

import {
  COMPACT_WIDTH,
  NARROW_WIDTH,
  resolveScreenLayout,
} from "@/constants/screen-layout";

/**
 * The layout of a screen.
 *
 * The app has to fit every screen of a phone: a phone narrower than 390
 * points cannot hold a row of a title and a long sentence, and a phone
 * narrower than 360 points cannot hold a row of two buttons.
 */
describe("the layout of a screen", () => {
  it("holds a pair of elements above the compact width", () => {
    expect(COMPACT_WIDTH).toBe(390);
  });

  it("holds a pair of actions above the narrow width", () => {
    expect(NARROW_WIDTH).toBe(360);
  });

  it("keeps the narrow width below the compact width", () => {
    expect(NARROW_WIDTH).toBeLessThan(COMPACT_WIDTH);
  });

  it("lets a pair of elements sit on one line on a normal phone", () => {
    const layout = resolveScreenLayout(430);

    expect(layout.isCompact).toBe(false);
    expect(layout.canPair).toBe(true);
    expect(layout.canPairActions).toBe(true);
  });

  it("stacks the pairs of elements on a small phone", () => {
    const layout = resolveScreenLayout(375);

    expect(layout.isCompact).toBe(true);
    expect(layout.canPair).toBe(false);
    expect(layout.canPairActions).toBe(true);
  });

  it("stacks the actions on the narrowest phone the app supports", () => {
    const layout = resolveScreenLayout(320);

    expect(layout.isCompact).toBe(true);
    expect(layout.isNarrow).toBe(true);
    expect(layout.canPair).toBe(false);
    expect(layout.canPairActions).toBe(false);
  });
});
