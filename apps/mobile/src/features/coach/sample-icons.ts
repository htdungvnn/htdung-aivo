import type { CoachChatSampleSubject } from "@aivo/coach-content";

/**
 * The icon of every subject of a sample message of the coach.
 *
 * The samples live in the shared package, so the Web app and the Mobile app
 * offer the same questions. The icon is not shared: the name of an icon
 * belongs to the icon set of the client, so the Mobile app maps the subject
 * of the sample onto the icon of its own set.
 */
export const COACH_SAMPLE_ICONS: Record<
  CoachChatSampleSubject,
  "arrow-back" | "restaurant" | "nutrition" | "barbell" | "scale" | "moon"
> = {
  plan: "arrow-back",
  meal: "restaurant",
  protein: "nutrition",
  workout: "barbell",
  weight: "scale",
  recovery: "moon",
};
