/**
 * The mark of the landing page of AIVO.
 *
 * The landing page carries the horizontal lockup of the brand: a squircle
 * badge with a geometric "A" glyph, the wordmark and the tagline. The shape
 * of the glyph lives here, next to the mark of the product in `mark.ts`, so
 * the two surfaces of the brand never drift apart.
 *
 * The glyph is drawn in a sixty unit space, the same space as the badge that
 * holds it, so a renderer scales the whole lockup with a single number.
 */

/**
 * The view box of the landing mark.
 *
 * The badge and its glyph are drawn in a sixty unit space.
 */
export const AIVO_LANDING_MARK_VIEW_BOX = "0 0 60 60";

/**
 * The size of the view box of the landing mark, as its two numbers.
 */
export const AIVO_LANDING_MARK_SIZE: [number, number] = [60, 60];

/**
 * The glyph of the landing mark.
 *
 * A sharp delta peak that falls into a clean arch, with a triangular
 * counter cut out of the middle. The counter is drawn in the field color of
 * the landing page, so the glyph reads as one shape on any surface.
 */
export const AIVO_LANDING_MARK_PATH =
  "M30 14 C31.1 14 32.1 14.7 32.5 15.7 L45 44 C45.5 45.1 44.8 46.5 43.6 46.7 C43.2 46.8 42.8 46.7 42.5 46.5 L34.5 41.5 C31.7 39.8 28.3 39.8 25.5 41.5 L17.5 46.5 C16.4 47.2 14.9 46.5 14.7 45.2 C14.6 44.8 14.7 44.4 14.9 44 L27.5 15.7 C27.9 14.7 28.9 14 30 14 Z";

/**
 * The counter of the landing glyph.
 *
 * A clean triangle in the middle of the letterform. It is drawn as a solid
 * shape rather than as a hole, so the glyph keeps one fill and one rule.
 */
export const AIVO_LANDING_MARK_COUNTER = "M30 25 L35.5 37 L24.5 37 Z";

/**
 * The corner radius of the badge of the landing mark.
 *
 * The badge is a soft square: three tenths of its width, so the shape stays
 * the same at every size.
 */
export const AIVO_LANDING_MARK_RADIUS = 18;
