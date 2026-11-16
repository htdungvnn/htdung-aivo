import type { Metadata } from "next";

import { NotificationsScreen } from "@/src/features/profile/notifications-screen";

export const metadata: Metadata = {
  title: "Profile — AIVO",
  description: "The preferences of your AIVO account.",
};

/**
 * The `notifications` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function NotificationsPage() {
  return <NotificationsScreen />;
}
