/**
 * The quick actions of AIVO.
 *
 * A quick action gives fast access to a task the user does every day without
 * adding a navigation destination. The actions are shortcuts to screens that
 * already exist, so they never grow the information architecture.
 */

import type { QuickAction, QuickActionId } from "@aivo/types";

/**
 * The quick actions, in the order they are presented.
 *
 * The order follows the day: the workout comes first, the food comes next
 * and the coach is the last resort, because the coach needs a question.
 */
export const QUICK_ACTIONS: readonly QuickAction[] = [
  {
    id: "start_workout",
    href: "/plan/workout",
    destination: "plan",
  },
  {
    id: "log_food",
    href: "/plan/nutrition/log",
    destination: "plan",
  },
  {
    id: "capture_food",
    href: "/plan/nutrition/capture",
    destination: "plan",
  },
  {
    id: "log_weight",
    href: "/profile/personal",
    destination: "profile",
  },
  {
    id: "ask_aivo",
    href: "/coach",
    destination: "coach",
  },
] as const;

/**
 * Resolve the quick action with the given identifier.
 *
 * @param id The identifier of the action.
 */
export function resolveQuickAction(id: QuickActionId): QuickAction | null {
  return QUICK_ACTIONS.find((action) => action.id === id) ?? null;
}
