import { CoachWorkspace } from "@/src/features/coach/coach-workspace";
import { CoachOverviewScreen } from "@/src/features/coach/coach-overview-screen";

/**
 * The overview of the Coach workspace.
 *
 * The route is the first view of the workspace: the state of the body and
 * the suggestions of the day.
 */
export default function CoachPage() {
  return (
    <CoachWorkspace>
      <CoachOverviewScreen />
    </CoachWorkspace>
  );
}
