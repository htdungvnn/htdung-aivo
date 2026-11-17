import { redirect } from "next/navigation";

/**
 * The former goals of the Progress.
 *
 * The route was a placeholder. The goals of the user live in the profile, so
 * a link to this address opens them instead of an empty page. The redirect
 * is temporary, so the address stays free for a later screen.
 */
export default function ProgressGoalsRoute() {
  redirect("/profile/goals");
}
