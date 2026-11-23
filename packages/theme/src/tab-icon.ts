/**
 * The renderer of the tab icon of AIVO.
 *
 * The browser tab shows a small square of the brand. The shape of that
 * square is the squircle badge of the landing page with the geometric "A"
 * glyph inside it, so the tab of the browser shows the same logo as the
 * navbar of the landing page.
 *
 * The geometry comes from `@aivo/theme`, so the icon of the tab and the
 * logo of the interface are never two different marks.
 */
import {
  AIVO_LANDING_MARK_COUNTER,
  AIVO_LANDING_MARK_PATH,
  AIVO_LANDING_MARK_RADIUS,
  AIVO_LANDING_MARK_SIZE,
} from "./landing-mark";
import {
  readLoops,
  renderLayers,
  roundedRectPath,
  scaleLoops,
  type RenderLayer,
  type Rgba,
} from "./mark-render";

/**
 * The size of the view box of the tab icon.
 *
 * The icon is drawn in a sixty unit space, the same space as the badge of
 * the landing mark.
 */
const VIEW_BOX: [number, number] = AIVO_LANDING_MARK_SIZE;

/**
 * The green of the brand, the `mint-500` of the landing palette.
 */
const MINT_500: Rgba = [16, 185, 129, 1];

/**
 * The light green of the brand, the `mint-300` of the landing palette.
 */
const MINT_300: Rgba = [110, 231, 183, 1];

/**
 * The deep green of the field of the landing page.
 */
const FOREST_900: Rgba = [5, 19, 13, 1];

/**
 * The width of the border of the badge, in the space of the view box.
 *
 * It is the width of the hairline of the design of the landing page.
 */
const BADGE_STROKE = 1.5;

/**
 * The color of the gradient of the glyph.
 *
 * The gradient runs from the light mint at the top left to the solid green
 * at the bottom right, the same direction as the accent of the page.
 *
 * @param x The horizontal position of the pixel.
 * @param y The vertical position of the pixel.
 */
function glyphColor(x: number, y: number, size: number): Rgba {
  const share = Math.max(0, Math.min(1, (x + y) / (2 * size)));

  return [
    Math.round(MINT_300[0] + (MINT_500[0] - MINT_300[0]) * share),
    Math.round(MINT_300[1] + (MINT_500[1] - MINT_300[1]) * share),
    Math.round(MINT_300[2] + (MINT_500[2] - MINT_300[2]) * share),
    1,
  ];
}

/**
 * The options of a tab icon render.
 */
export type TabIconOptions = {
  /** The size of the image, in pixels. */
  size: number;

  /**
   * The share of the image the badge covers, from 0 to 1.
   *
   * The default leaves a margin around the badge, so the badge never touches
   * the edge of the icon.
   */
  ratio?: number;

  /**
   * The color behind the badge, or `null` for a transparent image.
   *
   * The default is the deep green of the field of the landing page.
   */
  background?: Rgba | null;
};

/**
 * Render the tab icon of AIVO.
 *
 * The icon is the badge of the landing mark with the glyph inside it. The
 * counter of the glyph is cut out with the color of the field, so the glyph
 * reads as one shape at every size.
 *
 * @param options The options of the render.
 * @returns The pixels of the image, as RGBA bytes.
 */
export function renderTabIcon({
  size,
  ratio = 1,
  background = FOREST_900,
}: TabIconOptions): Uint8Array {
  const badge = readLoops(
    roundedRectPath(VIEW_BOX[0], VIEW_BOX[1], AIVO_LANDING_MARK_RADIUS),
  );

  const glyph = readLoops(AIVO_LANDING_MARK_PATH);
  const counter = readLoops(AIVO_LANDING_MARK_COUNTER);

  // The border of the badge is drawn as a ring: the outline of the badge and
  // the outline of the shape inside it. The even-odd rule leaves the band
  // between the two outlines filled.
  //
  // The width of the band is never thinner than a pixel, so the edge of the
  // badge stays visible at the small sizes a browser tab asks for.
  const stroke = Math.max(
    BADGE_STROKE,
    (VIEW_BOX[0] / size) * BADGE_STROKE,
  );

  const strokeLoops = [
    ...badge,
    ...readLoops(
      roundedRectPath(
        VIEW_BOX[0] - stroke * 2,
        VIEW_BOX[1] - stroke * 2,
        Math.max(0, AIVO_LANDING_MARK_RADIUS - stroke),
      ),
    ),
  ];

  const badgeLoops = scaleLoops(badge, VIEW_BOX, size, ratio);
  const glyphLoops = scaleLoops(glyph, VIEW_BOX, size, ratio);
  const counterLoops = scaleLoops(counter, VIEW_BOX, size, ratio);
  const ringLoops = scaleLoops(strokeLoops, VIEW_BOX, size, ratio);

  const layers: RenderLayer[] = [
    {
      loops: badgeLoops,
      color: [...MINT_500.slice(0, 3), 0.12] as Rgba,
    },
    {
      loops: ringLoops,
      color: [...MINT_500.slice(0, 3), 0.4] as Rgba,
    },
    {
      loops: glyphLoops,
      color: (x, y) => glyphColor(x, y, size),
    },
    {
      // The counter is drawn with the color of the field, so it is a hole in
      // the glyph instead of a hole in the image.
      loops: counterLoops,
      color: [...FOREST_900.slice(0, 3), 1] as Rgba,
    },
  ];

  return renderLayers({
    layers,
    size,
    background: background
      ? ([background[0], background[1], background[2]] as [number, number, number])
      : null,
  });
}
