/**
 * The palette of the Home dashboard of AIVO.
 *
 * The Home page is the screen the product opens on, so it carries its own
 * deep "forest" field with a mint accent, the same direction as the landing
 * page of `landing-colors.ts`. The palette lives here, next to the palette of
 * the product, so the Home of the Mobile app and the tokens of the landing
 * page never drift apart.
 *
 * The forest family is a single dark field, from the deepest band to the
 * lightest card. The mint family is the accent: the mint-500 is the solid
 * green of the buttons, and the mint-300 and the mint-400 are the readable
 * mint of the labels.
 *
 * Every value was checked against WCAG 2.1 with the foreground and the
 * background it is used on, in the same way as the palette of the product.
 */

/** The color roles of the Home dashboard. */
export type HomePalette = {
  /** The page background. */
  canvas: string;
  /** A card on the canvas. */
  surface: string;
  /** An inset inside a card: a row, a tile, a track. */
  surfaceLow: string;
  /** A raised block inside a card: a chip, a secondary button. */
  surfaceHigh: string;
  /** The darkest block, used as the track of a progress bar. */
  surfaceLowest: string;
  /** The most contrasted block, used as the track of a filled track. */
  surfaceHighest: string;
  /** A hairline border. */
  line: string;
  /** The primary text color. */
  ink: string;
  /** The secondary text color. */
  muted: string;
  /** The readable green: text, borders, icons and the focus ring. */
  brand: string;
  /** The solid green background of a primary action. */
  brandSurface: string;
  /** The ink on top of the `brandSurface` surface. */
  onBrand: string;
  /** The second accent of the dashboard, next to the brand. */
  tertiary: string;
  /** The muted outline of an inactive element. */
  outline: string;
  /** The destructive color. */
  danger: string;
};

/**
 * The dark palette of the Home dashboard.
 *
 * Dark is the default theme of AIVO, and the field of the Home page is a
 * deep forest green rather than a neutral black, so the brand keeps its
 * character.
 */
export const darkHomePalette: HomePalette = {
  canvas: "#081610",
  surface: "#14231C",
  surfaceLow: "#101E18",
  surfaceHigh: "#1E2D26",
  surfaceLowest: "#04110B",
  surfaceHighest: "#293831",
  line: "#3C4A42",
  ink: "#D5E7DC",
  muted: "#BBCABF",
  brand: "#4EDEA3",
  brandSurface: "#10B981",
  onBrand: "#003824",
  tertiary: "#68DBA9",
  outline: "#86948A",
  danger: "#FFB4AB",
};

/**
 * The light palette of the Home dashboard.
 *
 * The field is a soft off-white and the brand is a deep green, so the label
 * text stays readable at every opacity the interface uses.
 */
export const lightHomePalette: HomePalette = {
  canvas: "#F4F8F5",
  surface: "#FFFFFF",
  surfaceLow: "#EEF4F0",
  surfaceHigh: "#E1EBE5",
  surfaceLowest: "#FFFFFF",
  surfaceHighest: "#D6E3DA",
  line: "#D6E3DA",
  ink: "#10231A",
  muted: "#4E6157",
  brand: "#046B3B",
  brandSurface: "#10B981",
  onBrand: "#003824",
  tertiary: "#059669",
  outline: "#6E7F75",
  danger: "#A32020",
};

/**
 * The palette of the Home dashboard of a theme mode.
 */
export function homePaletteFor(mode: "dark" | "light"): HomePalette {
  return mode === "light" ? lightHomePalette : darkHomePalette;
}
