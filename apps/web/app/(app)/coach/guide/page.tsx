import { CoachWorkspace } from "@/src/features/coach/coach-workspace";
import { CoachGuideScreen } from "@/src/features/coach/coach-guide-screen";

/**
 * The guide of the camera.
 *
 * The route lives under the Coach destination, because the guide answers a
 * question about a session the user is about to train.
 */
export default function CoachGuidePage() {
  return (
    <CoachWorkspace>
      <CoachGuideScreen />
    </CoachWorkspace>
  );
}
