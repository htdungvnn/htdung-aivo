import { matchFont, type SkFont } from "@shopify/react-native-skia";

/**
 * The font the axis of a chart uses.
 *
 * The axis of Victory Native draws its labels with a Skia font, so the chart
 * needs one. The system font keeps the chart free of an asset.
 *
 * The font is resolved on the first use and never at the load of the module:
 * the module is also loaded by the exporter of the server and by the web
 * bundle, where Skia has no font manager and `matchFont` would throw.
 */
let cached: SkFont | null = null;

/**
 * Return the font of the axis of a chart.
 */
export function axisFont(): SkFont {
  if (!cached) {
    cached = matchFont({ fontSize: 10 });
  }

  return cached;
}
