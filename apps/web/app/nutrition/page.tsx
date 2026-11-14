import { permanentRedirect } from "next/navigation";

/**
 * The old path of the nutrition section.
 *
 * The nutrition moved under the Plan destination when the navigation of the
 * app was built. The old path answers with a permanent redirect, so an old
 * link and an old bookmark keep working.
 */
export default function LegacyNutritionRoute() {
  permanentRedirect("/plan/nutrition");
}