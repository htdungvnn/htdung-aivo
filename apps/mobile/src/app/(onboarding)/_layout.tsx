import { Stack } from "expo-router";

/**
 * The onboarding area of the app.
 *
 * The group is only reachable while the signed-in user has not completed the
 * onboarding. The state is provided by the root layout, so the flow always
 * resumes where the user left it.
 */
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
