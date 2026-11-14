/**
 * The camera switch of a session.
 *
 * The user does not always have the phone where the exercise wants it: a
 * squat is measured from the side, a curl from the front. The switch lets the
 * user turn the phone around without leaving the session.
 *
 * The logic of the switch lives in this file and not in the component, so the
 * choice of the camera can be tested without a camera and without a device.
 */

import type { CoachCameraFacing } from "@aivo/coach-content";

/**
 * The camera the switch turns to.
 */
export function nextCameraFacing(
  facing: CoachCameraFacing,
): CoachCameraFacing {
  return facing === "front" ? "back" : "front";
}

/**
 * The icon of the switch.
 *
 * The icon is filled when the back camera looks at the user and hollow when
 * the front one does, so the user can tell the two apart without reading the
 * label.
 */
export function cameraSwitchIcon(
  facing: CoachCameraFacing,
): "camera-reverse" | "camera-reverse-outline" {
  return facing === "front" ? "camera-reverse-outline" : "camera-reverse";
}
