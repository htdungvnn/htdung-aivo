import { permanentRedirect } from "next/navigation";

/**
 * The old path of the nutrition recommendations.
 *
 * The nutrition moved under the Plan destination when the navigation of the
 * app was built. The old path answers with a permanent redirect.
 */
export default function LegacyNutritionRecommendationsRoute() {
  permanentRedirect("/plan/nutrition/recommendations");
}