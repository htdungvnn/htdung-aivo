import { redirect } from "next/navigation";

/**
 * The former records of the Progress.
 *
 * The route was a placeholder. A link to it opens the analysis of the
 * Progress, as on Mobile, instead of an empty page. The redirect is
 * temporary, so the address stays free for a later screen.
 */
export default function ProgressRecordsRoute() {
  redirect("/progress");
}
