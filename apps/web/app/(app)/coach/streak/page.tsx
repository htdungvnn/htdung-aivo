import { permanentRedirect } from "next/navigation";

/**
 * The streak of the user, on the Web.
 *
 * The streak lives in the Progress destination, so this address redirects to
 * it.
 */
export default function CoachStreakRoute() {
  permanentRedirect("/progress/streak");
}
