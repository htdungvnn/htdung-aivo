import type { Ionicons } from "@expo/vector-icons";

/**
 * The sections of the plan.
 *
 * The module holds the sections as data, so the destination renders them and
 * a test can read them without rendering anything.
 */
export type PlanSection = {
  /** The id of the section. */
  id: "today" | "week" | "workout" | "missions";
  /** The label of the section. */
  labelKey:
    | "schedule.today.title"
    | "schedule.week.title"
    | "dashboard.card.workout"
    | "missions.title";
  /** The route the section opens. */
  href: string;
  /** The icon of the section. */
  icon: keyof typeof Ionicons.glyphMap;
  /** The test id of the section. */
  testID: string;
};

/**
 * The sections of the plan, in the order they are rendered.
 *
 * The plan of the day comes first: it is what the destination answers. The
 * nutrition is not one of the sections, because it has a destination of its
 * own: the meal plan is the sixth tab of the app.
 */
export const PLAN_SECTIONS: readonly PlanSection[] = [
  {
    id: "today",
    labelKey: "schedule.today.title",
    href: "/plan/today",
    icon: "today-outline",
    testID: "plan-section-today",
  },
  {
    id: "week",
    labelKey: "schedule.week.title",
    href: "/plan/week",
    icon: "calendar-outline",
    testID: "plan-section-week",
  },
  {
    id: "workout",
    labelKey: "dashboard.card.workout",
    // The workout home: the readiness, the start of a session and the
    // history. The row used to skip it and open the exercise picker, so the
    // readiness and the history were unreachable from the Plan.
    href: "/plan/workout",
    icon: "barbell-outline",
    testID: "plan-section-workout",
  },
  {
    id: "missions",
    labelKey: "missions.title",
    href: "/plan/missions",
    icon: "checkmark-circle-outline",
    testID: "plan-section-missions",
  },
];
