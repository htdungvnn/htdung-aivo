import { permanentRedirect } from "next/navigation";

/**
 * The old path of the signed-in home screen.
 *
 * The home screen moved to `/home` when the navigation of the app was built.
 * The old path answers with a permanent redirect, so an old link and an old
 * bookmark keep working.
 */
export default function LegacyAppRoute() {
  permanentRedirect("/home");
}