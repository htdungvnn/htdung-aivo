import { LandingPage } from "@/src/features/landing/landing-page";

/**
 * The public entry point of the AIVO web app.
 *
 * The landing page is the marketing surface; the signed-in experience lives
 * under `/app`.
 */
export default function LandingRoute() {
  return <LandingPage />;
}
