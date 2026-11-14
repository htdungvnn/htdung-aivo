import { permanentRedirect } from "next/navigation";

/**
 * The old path of the analysis dashboard.
 *
 * The analysis moved under the Progress destination when the navigation of
 * the app was built. The old path answers with a permanent redirect.
 */
export default function LegacyAnalysisRoute() {
  permanentRedirect("/progress");
}