import { AnalysisScreen } from "@/features/analysis/screens/analysis-screen";

/**
 * The analysis, the second view of the AI assistant.
 *
 * The Progress used to be a tab of its own. It moved into the assistant at
 * the request of the product owner: the assistant answers "what should I
 * do", and the analysis is what it bases the answer on.
 */
export default function CoachAnalysisRoute() {
  return <AnalysisScreen />;
}
