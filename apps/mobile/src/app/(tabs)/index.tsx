import { Redirect } from "expo-router";

/**
 * The entry of the signed-in area.
 *
 * The area opens on the Home destination. The route exists so the root of
 * the app has a screen of its own and the router never has to guess.
 */
export default function AppIndex() {
  return <Redirect href="/home" />;
}