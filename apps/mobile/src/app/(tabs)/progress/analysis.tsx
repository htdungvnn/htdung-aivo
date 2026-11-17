import { Redirect } from "expo-router";

/**
 * The analysis of the Progress.
 *
 * The overview of the analysis is the root of the Progress tab, and every
 * dimension has its own route under `/progress/analysis/<dimension>`. This
 * address used to render the dashboard of the Home a second time, so it now
 * opens the overview.
 */
export default function ProgressAnalysisRoute() {
  return <Redirect href="/progress" />;
}
