import { BodyScreen } from "@/features/body/screens/body-screen";

/**
 * The personal data route.
 *
 * The screen records the measurements of the body. The data is sensitive, so
 * the screen never leaves the signed-in area and never sends a measurement
 * anywhere but the AIVO API.
 */
export default function PersonalRoute() {
  return <BodyScreen />;
}
