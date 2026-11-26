import { permanentRedirect } from "next/navigation";

/**
 * The plan of the meals, on the Web.
 *
 * The Mobile app opens the plan inside the Meals destination, so the plan
 * lives at `/meals/plan` there. The Web app keeps the plan of the nutrition
 * under the Plan destination, so this address redirects to it.
 *
 * The redirect is permanent, so a link of the Mobile app keeps working in
 * the browser.
 */
export default function MealsPlanRoute() {
  permanentRedirect("/plan/nutrition/meal-plan");
}
