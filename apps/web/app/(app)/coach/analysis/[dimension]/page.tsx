import { permanentRedirect } from "next/navigation";

/**
 * The analysis of one dimension, on the Web.
 *
 * The dimension of the analysis lives in the Progress destination, so this
 * address redirects to it with the same dimension.
 */
export default function CoachAnalysisDimensionRoute({
  params,
}: {
  params: { dimension: string };
}) {
  permanentRedirect(`/progress/analysis/${encodeURIComponent(params.dimension)}`);
}
