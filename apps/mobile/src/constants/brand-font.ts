/**
 * The typeface of AIVO.
 *
 * Plus Jakarta Sans is the only typeface of the product. The Web app loads
 * it from its own fonts folder; the Mobile app loads the same family from
 * its own assets folder.
 *
 * The name is the one the platform uses to resolve the typeface, so it is
 * the single value every style of the app reads.
 */
export const BRAND_FONT_FAMILY = "PlusJakartaSans";

/**
 * The weights the typeface of the product offers.
 *
 * The file of the typeface is a variable font: it carries the whole range
 * from 200 to 800, so a weight never falls back to a synthetic bold.
 */
export const BRAND_FONT_WEIGHTS = {
  extralight: 200,
  light: 300,
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
} as const;
