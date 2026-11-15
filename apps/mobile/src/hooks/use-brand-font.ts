import { useFonts } from "expo-font";

import { BRAND_FONT_FAMILY } from "@/constants/brand-font";

/**
 * The brand typeface of AIVO.
 *
 * The file of the typeface is a variable font: it carries the whole range
 * from 200 to 800, so every weight of the interface is a real weight of the
 * typeface and never a synthetic bold.
 *
 * The screen falls back to the platform typeface until the brand font is
 * loaded, so a slow load never blocks the interface.
 */
export function useBrandFont(): boolean {
  const [loaded] = useFonts({
    [BRAND_FONT_FAMILY]: require("../../assets/fonts/PlusJakartaSans.ttf"),
  });

  return loaded;
}
