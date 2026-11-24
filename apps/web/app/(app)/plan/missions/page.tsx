import { redirect } from "next/navigation";

/**
 * The former missions of the Plan.
 *
 * The missions are a part of the Home, so the address moved there. The
 * redirect is temporary, so the old address stays free for a later screen
 * and never shows an empty page.
 */
export default function PlanMissionsRoute() {
  redirect("/home/missions");
}
