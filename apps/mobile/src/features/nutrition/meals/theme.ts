/**
 * The palette of the Meals destination.
 *
 * The Meals destination carries the deep forest field of the app, the same
 * direction as the Home page, the Plan page and the AI assistant, so the four
 * pages of the app speak one visual language.
 *
 * The roles come from the shared forest palette of `@aivo/theme`, so a
 * component of the Meals never names a hex and the Web app and the Mobile
 * app read the same values.
 */

export { useForestColors as useMealsColors } from "@/hooks/use-forest-colors";
export type { ForestColorRoles as MealsColorRoles } from "@/hooks/use-forest-colors";
