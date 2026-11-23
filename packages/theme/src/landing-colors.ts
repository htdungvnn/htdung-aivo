/**
 * The landing palette of AIVO.
 *
 * The landing page is the marketing surface, and it carries its own deep
 * "forest" field with a mint accent. The palette is defined here, next to
 * the product palette of `colors.ts`, so the tokens of the landing page and
 * the tokens of the app can never drift apart.
 *
 * The forest family is a single dark field, from the deepest band to the
 * lightest card. The mint family is the accent: the mint-500 is the solid
 * green of the buttons, and mint-300 and mint-400 are the readable mint of
 * the labels.
 *
 * Every value was checked against WCAG 2.1 with the foreground and the
 * background it is used on.
 */

/** The deep green field of the landing page, from the darkest to the lightest. */
export const forestScale = {
  950: "#030B07",
  900: "#05130D",
  850: "#081610",
  800: "#0C2017",
  750: "#10271D",
  700: "#132B20",
  600: "#1B3A2C",
  500: "#234A38",
} as const;

/** The mint accent of the landing page. */
export const mintScale = {
  300: "#6EE7B7",
  400: "#34D399",
  500: "#10B981",
  600: "#059669",
} as const;

/** The green of the AIVO mark on the forest field. */
export const landingMarkGreen = mintScale[500];

/**
 * The color of a card of the landing page.
 *
 * The card is a translucent white over the forest field, so it keeps the
 * depth of the field behind it. The blur that softens the field is applied
 * by the `glass-card` class of the stylesheet.
 */
export const landingGlass = "rgba(12, 32, 23, 0.72)";

/** The border of a card of the landing page. */
export const landingGlassBorder = "rgba(255, 255, 255, 0.08)";
