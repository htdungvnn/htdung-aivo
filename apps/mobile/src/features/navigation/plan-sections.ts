import type { Ionicons } from "@expo/vector-icons";

/**
 * The sections of the plan.
 *
 * The module holds the sections as data, so the destination renders them and
 * a test can read them without rendering anything.
 */
export type PlanSection = {
  /** The id of the section. */
  id: "today" | "week" | "missions";
  /** The label of the section. */
  labelKey: "schedule.today.title" | "schedule.week.title" | "missions.title";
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
 * workout is not a row any more: it is the "Tập luyện" tab of the Plan page,
 * next to the plan of the day. The nutrition has a destination of its own.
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
    id: "missions",
    labelKey: "missions.title",
    href: "/home/missions",
    icon: "checkmark-circle-outline",
    testID: "plan-section-missions",
  },
];
