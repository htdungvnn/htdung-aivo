/**
 * The palette of the guide of the exercises.
 *
 * The guide is read before a session, in a bright gym or in a dark room, so
 * it carries its own deep forest field with a mint accent: the direction of
 * the landing page and of the Home page, so the guide speaks the same visual
 * language as the rest of the product.
 *
 * The palette lives here, next to the other palettes of the theme, so the
 * Web app and the Mobile app read the same values and only one table of
 * colors exists.
 *
 * The roles are named after what they draw, not after what they look like:
 * the canvas is the field of the screen, the card is a panel on it, the
 * line is a hairline border and the danger is the mistake the coach
 * corrects.
 *
 * Every value was checked against WCAG 2.1 with the foreground and the
 * background it is used on, in the same way as the other palettes.
 */

/** The color roles of the guide of the exercises. */
export type GuidePalette = {
  /** The page background: the deep forest field. */
  canvas: string;
  /** A card on the canvas: the module shells of the guide. */
  surface: string;
  /** An inset inside a card: a row, a chip, a track. */
  surfaceLow: string;
  /** A raised block inside a card: the tag of the camera. */
  surfaceHigh: string;
  /** The darkest block, used behind the picture of the anatomy. */
  surfaceLowest: string;
  /** A hairline border. */
  line: string;
  /** The primary text color. */
  ink: string;
  /** The secondary text color. */
  muted: string;
  /** The readable green: text, borders, icons and the focus ring. */
  brand: string;
  /** The solid green background of the primary action. */
  brandSurface: string;
  /** The ink on top of the `brandSurface` surface. */
  onBrand: string;
  /** The mint of the accents: the second green of the field. */
  accent: string;
  /** The destructive color, used by the mistakes of the guide. */
  danger: string;
  /** The surface of the mistakes: the panel of the warnings. */
  dangerSurface: string;
  /** The border of the mistakes. */
  dangerLine: string;
  /** The soft green of the highlights inside the text. */
  highlight: string;
};

/**
 * The dark palette of the guide.
 *
 * Dark is the default theme of AIVO, so the field of the guide is a deep
 * forest green rather than a neutral black, so the brand keeps its
 * character.
 */
export const darkGuidePalette: GuidePalette = {
  canvas: "#030D07",
  surface: "#0A1C14",
  surfaceLow: "#071610",
  surfaceHigh: "#123325",
  surfaceLowest: "#05130D",
  line: "#1F3B2D",
  ink: "#F1F8F3",
  muted: "#94A3B8",
  brand: "#34D399",
  brandSurface: "#10B981",
  onBrand: "#021B10",
  accent: "#6EE7B7",
  danger: "#FB7185",
  dangerSurface: "#1F0C12",
  dangerLine: "#4C0519",
  highlight: "#6EE7B7",
};

/**
 * The light palette of the guide.
 *
 * The field is a soft off-white and the brand is a deep green, so the label
 * text stays readable at every opacity the interface uses.
 */
export const lightGuidePalette: GuidePalette = {
  canvas: "#F4F8F5",
  surface: "#FFFFFF",
  surfaceLow: "#EEF4F0",
  surfaceHigh: "#E1EBE5",
  surfaceLowest: "#FFFFFF",
  line: "#D6E3DA",
  ink: "#10231A",
  muted: "#4E6157",
  brand: "#046B3B",
  brandSurface: "#10B981",
  onBrand: "#021B10",
  accent: "#059669",
  danger: "#A32020",
  dangerSurface: "#FDECEC",
  dangerLine: "#F4C7C7",
  highlight: "#046B3B",
};

/**
 * The palette of the guide of a theme mode.
 */
export function guidePaletteFor(mode: "dark" | "light"): GuidePalette {
  return mode === "light" ? lightGuidePalette : darkGuidePalette;
}
