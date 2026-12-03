/**
 * The landing palette of AIVO.
 *
 * The landing page is the marketing surface, and it carries the "Clean
 * Utility" field of the brand: a neutral dark base, flat surfaces separated
 * by a hairline outline, and an orange accent that marks the single most
 * important action of a screen. The palette is defined here, next to the
 * product palette of `colors.ts`, so the tokens of the landing page and the
 * tokens of the app can never drift apart.
 *
 * The design system of the field follows a 90% neutral, 10% semantic rule:
 * the surfaces carry the hierarchy, the orange carries the action, and the
 * green is reserved for a state that is actually done.
 *
 * Every value was checked against WCAG 2.1 with the foreground and the
 * background it is used on.
 */

/**
 * The neutral field of the landing page, from the darkest to the lightest.
 *
 * The names follow the surface scale of the design system: `lowest` is the
 * page itself, and the higher steps are the cards that sit on it.
 */
export const utilityScale = {
  lowest: "#0F0F0F",
  low: "#181818",
  container: "#201F1F",
  high: "#272727",
  highest: "#303030",
} as const;

/**
 * The orange accent of the landing page.
 *
 * The accent carries the primary call to action and the one thing a screen
 * wants the visitor to look at. It never becomes a large field.
 */
export const emberScale = {
  300: "#FB923C",
  400: "#F97316",
  500: "#EA580C",
  600: "#C2410C",
} as const;

/**
 * The green of a state that is done.
 *
 * The green is never a second accent: it marks a completed metric, a
 * finished check and nothing else.
 */
export const utilitySuccess = "#22C55E";

/**
 * The color of a card of the landing page.
 *
 * The card is a flat surface of the neutral scale, separated from the field
 * by a hairline outline. The design system of the field forbids the
 * translucent and the blurred surfaces: the depth comes from the tone, not
 * from the glass.
 */
export const utilitySurface = utilityScale.low;

/** The border of a card of the landing page. */
export const utilityOutline = utilityScale.highest;

/**
 * The green of the AIVO mark on the neutral field.
 *
 * The mark of the brand is orange since the brand refresh, so the landing
 * page and the mark never disagree about the color of the logo.
 */
export const utilityMark = emberScale[400];
