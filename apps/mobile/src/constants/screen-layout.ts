/**
 * The layout of a screen.
 *
 * The app has to fit every screen of a phone: a phone narrower than 390
 * points cannot hold a row of a title and a long sentence, and a phone
 * narrower than 360 points cannot hold a row of two buttons.
 *
 * The breakpoints live here rather than in a hook, so the decision is a pure
 * function and a test can read it without rendering anything.
 */

/** The width below which the interface is compact. */
export const COMPACT_WIDTH = 390;

/** The width below which the interface is very narrow. */
export const NARROW_WIDTH = 360;

/**
 * The layout of a screen of a given width.
 */
export type ScreenLayout = {
  /** The width of the window, in points. */
  width: number;
  /** True when the window is narrower than {@link COMPACT_WIDTH}. */
  isCompact: boolean;
  /** True when the window is narrower than {@link NARROW_WIDTH}. */
  isNarrow: boolean;
  /** True when two elements may sit on one line. */
  canPair: boolean;
  /** True when the actions of the screen may sit on one line. */
  canPairActions: boolean;
};

/**
 * Resolve the layout of a screen of a given width.
 *
 * @param width The width of the window, in points.
 */
export function resolveScreenLayout(width: number): ScreenLayout {
  const isCompact = width < COMPACT_WIDTH;
  const isNarrow = width < NARROW_WIDTH;

  return {
    width,
    isCompact,
    isNarrow,
    canPair: !isCompact,
    canPairActions: !isNarrow,
  };
}
