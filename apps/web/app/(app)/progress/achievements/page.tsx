import { redirect } from "next/navigation";

/**
 * The former achievements of the Progress.
 *
 * The route was a placeholder. The streak and the level of the user are
 * what AIVO calculates today, so a link to this address opens the streak.
 * The redirect is temporary, so the address stays free for a later screen.
 */
export default function ProgressAchievementsRoute() {
  redirect("/progress/streak");
}
