/**
 * The renderer of the tab icon of AIVO.
 *
 * The browser tab shows a small square of the brand. The shape of that
 * square is the badge of the brand with the geometric mark inside it, so the
 * tab of the browser shows the same logo as the navbar of the landing page.
 *
 * The geometry comes from `@aivo/theme`, so the icon of the tab and the
 * logo of the interface are never two different marks.
 */
import { parseHex, renderBrandLockup } from "./brand-mark-render";
import { emberScale, utilityScale } from "./landing-colors";
import type { Rgba } from "./mark-render";

/**
 * The neutral dark of the field of the landing page.
 */
const FIELD: Rgba = [...parseHex(utilityScale.lowest), 1];

/**
 * The orange accent of the landing page.
 *
 * The tab of the browser shows the mark of the landing page, so it carries
 * the accent of the landing page and not the green of the product.
 */
const ACCENT: [number, number, number] = parseHex(emberScale[400]);

/**
 * The two ends of the gradient of the mark of the landing page.
 */
const GRADIENT_ENDS: [[number, number, number], [number, number, number]] = [
  parseHex(emberScale[300]),
  parseHex(emberScale[500]),
];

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
   * The default is the neutral dark of the field of the landing page.
   */
  background?: Rgba | null;
};

/**
 * Render the tab icon of AIVO.
 *
 * The icon is the badge of the brand with the mark inside it. The mark is
 * painted with the gradient of the landing page, so the icon reads as one
 * shape at every size.
 *
 * @param options The options of the render.
 * @returns The pixels of the image, as RGBA bytes.
 */
export function renderTabIcon({
  size,
  ratio = 1,
  background = FIELD,
}: TabIconOptions): Uint8Array {
  return renderBrandLockup({
    size,
    ratio,
    accent: ACCENT,
    gradientEnds: GRADIENT_ENDS,
    background: background
      ? ([background[0], background[1], background[2]] as [number, number, number])
      : null,
  });
}
