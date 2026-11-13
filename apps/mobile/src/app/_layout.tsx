import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme, View } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider, useAuth } from "@/features/auth/hooks/use-auth";
import { resolveOnboardingGuard } from "@/features/onboarding/guard";
import {
  OnboardingProvider,
  useOnboarding,
} from "@/features/onboarding/hooks/use-onboarding";

SplashScreen.preventAutoHideAsync();

/**
 * The root navigator.
 *
 * The signed-in area, the sign-in area and the onboarding area are mutually
 * exclusive. Protected content is never rendered before the stored session has
 * been validated by the API, so the initial state blocks the whole navigator
 * until the session check finishes.
 */
function RootNavigator() {
  const { state } = useAuth();
  const { loadState, state: onboardingState } = useOnboarding();

  const isResolved = state !== "unknown";
  const isAuthenticated = state === "authenticated";

  // The server owns the onboarding state, so the app area is only offered
  // once it is known. A user who dismissed the onboarding can still use the
  // app and resume the flow later.
  const {
    canShowApp,
    needsOnboarding,
    isResolved: isOnboardingResolved,
  } = resolveOnboardingGuard({
    isAuthenticated,
    state: onboardingState,
    loadState,
  });

  return (
    <View style={styles.container}>
      {isResolved && isOnboardingResolved ? (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected
            guard={canShowApp}
            redirectTo={needsOnboarding ? "/onboarding" : "/login"}
          >
            <Stack.Screen name="(tabs)" />
          </Stack.Protected>

          <Stack.Protected guard={needsOnboarding} redirectTo="/">
            <Stack.Screen name="(onboarding)" />
          </Stack.Protected>

          <Stack.Protected guard={!isAuthenticated} redirectTo="/">
            <Stack.Screen name="(auth)" />
          </Stack.Protected>

          <Stack.Screen name="auth/callback" />
        </Stack>
      ) : null}

      <AnimatedSplashOverlay />
    </View>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <OnboardingProvider>
          <RootNavigator />
        </OnboardingProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = {
  container: {
    flex: 1,
  } as const,
};
