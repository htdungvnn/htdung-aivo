import { permanentRedirect } from "next/navigation";

/**
 * The analysis of the assistant, on the Web.
 *
 * The Mobile app moved the analysis into the assistant, so the analysis
 * lives under `/coach/analysis` there. The Web app keeps its six
 * destinations, so the analysis stays in the Progress destination and this
 * address redirects to it.
 *
 * The redirect is permanent, so a link of the Mobile app keeps working in
 * the browser.
 */
export default function CoachAnalysisRoute() {
  permanentRedirect("/progress/analysis");
}
