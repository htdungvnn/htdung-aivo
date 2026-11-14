import { permanentRedirect } from "next/navigation";

/**
 * The old path of the food scan.
 *
 * The nutrition moved under the Plan destination when the navigation of the
 * app was built. The old path answers with a permanent redirect.
 */
export default function LegacyNutritionScanRoute() {
  permanentRedirect("/plan/nutrition/scan");
}