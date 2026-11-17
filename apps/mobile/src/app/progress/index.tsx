import { Redirect } from "expo-router";

/**
 * The former Progress tab.
 *
 * The Progress moved into the AI assistant as its analysis. The address keeps
 * working for a link, a notification or an email that still points here.
 */
export default function ProgressRedirect() {
  return <Redirect href="/coach/analysis" />;
}
