/**
 * The renderer of the AIVO brand mark.
 *
 * The app icon, the splash icon, the adaptive icons and the favicons are
 * raster assets, but they must show the very same shape as the interface.
 * So they are rendered from the shared geometry of the brand, never
 * hand-drawn and never cropped out of a bitmap.
 *
 * The renderer has no third-party dependency. It reads the geometry of the
 * mark and fills it with the scanline algorithm of `mark-render.ts`, so the
 * assets never depend on a rasterizer being installed.
 *
 * The module imports nothing, so the generator scripts can load it with the
 * Node type stripper.
 */
import {
  AIVO_BADGE_FILL_OPACITY,
  AIVO_BADGE_RADIUS,
  AIVO_BADGE_STROKE,
  AIVO_BADGE_STROKE_OPACITY,
  AIVO_MARK_GRADIENT_FROM,
  AIVO_MARK_GRADIENT_TO,
  AIVO_MARK_PATH,
  AIVO_MARK_SIZE,
} from "./mark";
import {
  readLoops,
  renderLayers,
  roundedRectPath,
  scaleLoops,
  type RenderLayer,
  type Rgba,
} from "./mark-render";

/**
 * A color, as its red, green and blue channels.
 */
export type Rgb = [number, number, number];

/**
 * Parse a hex color into its red, green and blue channels.
 */
export function parseHex(hex: string): Rgb {
  const value = hex.replace("#", "");

  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

/**
 * The size of the view box of the mark.
 */
const VIEW_BOX = AIVO_MARK_SIZE;

/**
 * The options of a brand mark render.
 */
export type BrandMarkRenderOptions = {
  /** The size of the image, in pixels. */
  size: number;

  /**
   * The share of the image the mark covers, from 0 to 1.
   *
   * The default fills the image, so the mark touches no edge of it.
   */
  ratio?: number;

  /**
   * The color of the mark.
   *
   * The default is the solid green of the brand, so every derived asset
   * carries the same green.
   */
  color?: Rgb;

  /**
   * The color behind the mark, or `null` for a transparent image.
   *
   * The default is a transparent image, so the mark can be placed on any
   * field.
   */
  background?: Rgb | null;

  /**
   * Paints the mark with a gradient instead of a solid color.
   *
   * The gradient runs from the light green at the top left to the solid
   * green at the bottom right, the same direction as the accent of the
   * landing page.
   */
  gradient?: boolean;

  /**
   * The two ends of the gradient of the mark.
   *
   * The default is the green of the brand. The landing page and the icon of
   * the browser tab use the orange of the landing palette, so the mark of
   * the landing page is the mark the tab shows.
   */
  gradientEnds?: [Rgb, Rgb];
};

/**
 * The green of the brand, the `mint-500` of the landing palette.
 */
const BRAND_GREEN: Rgb = parseHex(AIVO_MARK_GRADIENT_TO);

/**
 * The color of the gradient of the mark at a position of the image.
 *
 * @param x The horizontal position of the pixel.
 * @param y The vertical position of the pixel.
 * @param size The size of the image, in pixels.
 * @param ends The two ends of the gradient.
 */
function gradientColor(
  x: number,
  y: number,
  size: number,
  ends: [Rgb, Rgb],
): Rgba {
  const [from, to] = ends;

  const share = Math.max(0, Math.min(1, (x + y) / (2 * size)));

  return [
    Math.round((from[0] ?? 0) + ((to[0] ?? 0) - (from[0] ?? 0)) * share),
    Math.round((from[1] ?? 0) + ((to[1] ?? 0) - (from[1] ?? 0)) * share),
    Math.round((from[2] ?? 0) + ((to[2] ?? 0) - (from[2] ?? 0)) * share),
    1,
  ];
}

/**
 * Render the brand mark of AIVO.
 *
 * The mark is scaled to the share of the image the caller asks for and
 * centered inside it, so the mark never touches the edge of the icon.
 *
 * @param options The options of the render.
 * @returns The pixels of the image, as RGBA bytes.
 */
export function renderBrandMark({
  size,
  ratio = 1,
  color = BRAND_GREEN,
  background = null,
  gradient = false,
  gradientEnds = [
    parseHex(AIVO_MARK_GRADIENT_FROM),
    parseHex(AIVO_MARK_GRADIENT_TO),
  ],
}: BrandMarkRenderOptions): Uint8Array {
  const loops = scaleLoops(
    readLoops(AIVO_MARK_PATH),
    VIEW_BOX,
    size,
    ratio,
  );

  const layers: RenderLayer[] = [
    {
      loops,
      color: gradient
        ? (x, y) => gradientColor(x, y, size, gradientEnds)
        : ([color[0], color[1], color[2], 1] as Rgba),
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

/**
 * The options of a brand lockup render.
 */
export type BrandLockupRenderOptions = {
  /** The size of the image, in pixels. */
  size: number;

  /**
   * The share of the image the lockup covers, from 0 to 1.
   *
   * The default fills the image, so the lockup touches no edge of it.
   */
  ratio?: number;

  /**
   * The color behind the lockup, or `null` for a transparent image.
   */
  background?: Rgb | null;

  /**
   * The color of the badge and of the mark of the lockup.
   *
   * The default is the green of the brand. The landing page and the icon of
   * the browser tab use the orange of the landing palette, so the mark of
   * the landing page is the mark the tab shows.
   */
  accent?: Rgb;

  /**
   * The two ends of the gradient of the mark.
   *
   * The default is the green of the brand.
   */
  gradientEnds?: [Rgb, Rgb];
};

/**
 * Render the lockup of the brand of AIVO.
 *
 * The lockup is the badge of the brand with the mark inside it: a
 * translucent green tile with a hairline green border, and the mark painted
 * with the gradient of the brand.
 *
 * It is the shape of the icon of the browser tab and of the icon of the
 * landing page, so the tab of the browser and the logo of the page carry
 * the same badge.
 *
 * @param options The options of the render.
 * @returns The pixels of the image, as RGBA bytes.
 */
export function renderBrandLockup({
  size,
  ratio = 1,
  background = null,
  accent = BRAND_GREEN,
  gradientEnds = [
    parseHex(AIVO_MARK_GRADIENT_FROM),
    parseHex(AIVO_MARK_GRADIENT_TO),
  ],
}: BrandLockupRenderOptions): Uint8Array {
  const badge = readLoops(
    roundedRectPath(VIEW_BOX[0], VIEW_BOX[1], AIVO_BADGE_RADIUS),
  );

  // The border of the badge is drawn as a ring: the outline of the badge and
  // the outline of the shape inside it. The even-odd rule leaves the band
  // between the two outlines filled.
  //
  // The width of the band is never thinner than a pixel, so the edge of the
  // badge stays visible at the small sizes a browser tab asks for.
  const stroke = Math.max(
    AIVO_BADGE_STROKE,
    (VIEW_BOX[0] / size) * AIVO_BADGE_STROKE,
  );

  const ring = [
    ...badge,
    ...readLoops(
      roundedRectPath(
        VIEW_BOX[0] - stroke * 2,
        VIEW_BOX[1] - stroke * 2,
        Math.max(0, AIVO_BADGE_RADIUS - stroke),
      ),
    ),
  ];

  const mark = readLoops(AIVO_MARK_PATH);

  const layers: RenderLayer[] = [
    {
      loops: scaleLoops(badge, VIEW_BOX, size, ratio),
      color: [
        accent[0],
        accent[1],
        accent[2],
        AIVO_BADGE_FILL_OPACITY,
      ],
    },
    {
      loops: scaleLoops(ring, VIEW_BOX, size, ratio),
      color: [
        accent[0],
        accent[1],
        accent[2],
        AIVO_BADGE_STROKE_OPACITY,
      ],
    },
    {
      loops: scaleLoops(mark, VIEW_BOX, size, ratio),
      color: (x, y) => gradientColor(x, y, size, gradientEnds),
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
