import { NotificationsScreen } from "@/features/profile/screens/notifications-screen";

/**
 * The `notifications` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function NotificationsRoute() {
  return <NotificationsScreen />;
}
