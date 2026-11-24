import type { Metadata } from "next";

import { UserInfoScreen } from "@/src/features/profile/user-info-screen";

export const metadata: Metadata = {
  title: "Your information — AIVO",
  description: "Everything AIVO uses to calculate your target.",
};

/**
 * The page of the information of the user.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function UserInfoPage() {
  return <UserInfoScreen />;
}
