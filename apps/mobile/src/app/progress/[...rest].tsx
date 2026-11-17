import { Redirect } from "expo-router";

/**
 * Any other former address of the Progress.
 *
 * The goals, the records and the achievements of the Progress were
 * placeholders. A link to one of them opens the analysis of the assistant
 * instead of an unknown route.
 */
export default function ProgressFallbackRedirect() {
  return <Redirect href="/coach/analysis" />;
}
