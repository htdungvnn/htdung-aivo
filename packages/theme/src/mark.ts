/**
 * The geometry of the AIVO mark.
 *
 * The mark is the geometric "A" of the brand: a sharp delta peak whose two
 * strokes lift from the lower left to the apex and fall to the lower right,
 * with a clean arch under the peak. The geometry lives here so no surface of
 * the product can drift apart: the Web app draws it as an inline SVG, the
 * Mobile app draws it with `react-native-svg`, and the app icon, the splash
 * icon and the favicons are rasterized from it by the scripts of
 * `scripts/`. Only the renderer differs, never the shape.
 *
 * The mark is the source of every derived asset: the app icon, the splash
 * icon, the adaptive icons, the favicons and the marks used inside the app.
 * No surface of AIVO draws its own version of it.
 *
 * The mark carries no word inside itself, so it never duplicates the
 * wordmark next to it.
 */

/**
 * The view box of the mark.
 *
 * The mark is drawn in a sixty unit space, the same space as the badge of
 * the lockup, so a renderer scales the whole lockup with a single number.
 */
export const AIVO_MARK_VIEW_BOX = "0 0 60 60";

/**
 * The size of the view box of the mark, as its two numbers.
 *
 * A renderer needs the numbers, not the string of the view box, so they are
 * resolved here once.
 */
export const AIVO_MARK_SIZE: [number, number] = [60, 60];

/**
 * The outline of the mark.
 *
 * A sharp delta peak that falls into a clean arch. The path holds the outer
 * outline of the shape only: the mark is a solid silhouette, so it has no
 * counter and it is filled with the plain rule.
 *
 * The shape is the mark of the new logo of AIVO: a taller and narrower
 * delta, whose two legs fall further apart and whose tips are cut at a
 * sharper angle than the mark they replace.
 */
export const AIVO_MARK_PATH =
  "M 30 10.74 C 29.68 12.78 30.36 13.004 31.73 12.872 L 45.37 42.901 C 42.656 41.452 43.093 43.941 44.166 43.941 L 34.847 38.278 C 32.92 36.804 32.4 37.18 30 36.653 C 27.6 37.18 27.08 36.804 25.153 38.278 L 15.834 43.941 C 16.907 43.941 17.344 41.452 14.63 42.901 L 28.27 12.872 C 29.64 13.004 30.32 12.78 30 10.74 Z";

/**
 * The corner radius of the badge of the lockup.
 *
 * The badge is a soft square: three tenths of its width, so the shape stays
 * the same at every size.
 */
export const AIVO_BADGE_RADIUS = 18;

/**
 * The width of the border of the badge of the lockup, in the space of the
 * view box.
 *
 * It is the hairline of the design of the brand.
 */
export const AIVO_BADGE_STROKE = 1.5;

/**
 * The opacity of the fill of the badge of the lockup.
 *
 * The badge is a translucent green tile, so the field behind it keeps its
 * depth.
 */
export const AIVO_BADGE_FILL_OPACITY = 0.12;

/**
 * The opacity of the border of the badge of the lockup.
 *
 * The border is a hairline, so it stays quiet next to the mark.
 */
export const AIVO_BADGE_STROKE_OPACITY = 0.4;

/**
 * The light green of the gradient of the mark.
 *
 * It is the `mint-300` of the landing palette, and it is the top left end of
 * the gradient of the mark.
 */
export const AIVO_MARK_GRADIENT_FROM = "#6EE7B7";

/**
 * The solid green of the gradient of the mark.
 *
 * It is the `mint-500` of the landing palette, and it is the bottom right
 * end of the gradient of the mark.
 */
export const AIVO_MARK_GRADIENT_TO = "#10B981";

/**
 * The tight view box of the mark.
 *
 * The mark is drawn in a sixty unit space, but the shape itself only fills
 * the middle of it. A renderer that wants the mark to fill its own square
 * uses this view box, so the mark never looks smaller than the icon next to
 * it.
 *
 * The box is square and the shape sits in the middle of it, so the mark
 * keeps its proportions: a renderer that scales it never stretches it.
 */
export const AIVO_MARK_TIGHT_VIEW_BOX = "13.395 10.74 33.21 33.21";

/**
 * The tight box of the mark, as its four numbers.
 *
 * It is the same box as `AIVO_MARK_TIGHT_VIEW_BOX`, resolved for the
 * rasterizer.
 */
export const AIVO_MARK_TIGHT_BOX: [number, number, number, number] = [
  13.395, 10.74, 33.21, 33.21,
];

/**
 * The name of the brand.
 *
 * The brand name is always written in capitals. A screen never builds it
 * from parts, so the name can never be misspelled.
 */
export const AIVO_BRAND_NAME = "AIVO";
