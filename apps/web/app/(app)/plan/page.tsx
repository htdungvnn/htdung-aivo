"use client";

import { PlanScreen } from "@/src/features/plan/plan-screen";

/**
 * The Plan destination.
 *
 * The Plan answers the question "what should I do?". The workspace of the day
 * comes first, because the day itself is the answer: the user opens the Plan
 * and sees the metrics of the day, the stream of its activities and the
 * tools that shape it, without a click.
 *
 * The other parts of the plan stay reachable from the workspace: the schedule
 * of the week and of the month, the missions, the nutrition and the
 * preferences of the schedule. The missions card stays on the home screen.
 */
export default function PlanPage() {
  return <PlanScreen />;
}
