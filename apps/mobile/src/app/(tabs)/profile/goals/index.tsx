import { GoalsScreen } from "@/features/profile/screens/goals-screen";

/**
 * The `goals` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function GoalsRoute() {
  return <GoalsScreen />;
}
