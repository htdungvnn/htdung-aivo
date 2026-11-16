import { EmailScreen } from "@/features/profile/screens/email-screen";

/**
 * The `email` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function EmailRoute() {
  return <EmailScreen />;
}
