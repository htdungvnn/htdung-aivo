import { Stack } from 'expo-router';

/**
 * The sign-in area of the app.
 *
 * The group is only reachable while the user is unauthenticated; the root
 * layout redirects authenticated users into the application.
 */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
