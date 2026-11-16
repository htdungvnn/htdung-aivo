import { LanguageScreen } from "@/features/profile/screens/language-screen";

/**
 * The `language` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function LanguageRoute() {
  return <LanguageScreen />;
}
