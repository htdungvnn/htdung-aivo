"use client";

import { AnalysisDimensionScreen } from "@/src/features/analysis/analysis-dimension-screen";

/**
 * The screen of a single dimension of the analysis.
 *
 * The dimension comes from the URL, so the screen refuses anything it does
 * not know instead of rendering a broken page.
 */
export default function AnalysisDimensionPage({
  params,
}: {
  params: { dimension: string };
}) {
  return <AnalysisDimensionScreen dimension={params.dimension} />;
}
