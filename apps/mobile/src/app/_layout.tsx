import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider, useAuth } from "@/features/auth/hooks/use-auth";
import { VoicePreferencesProvider } from "@/features/coach/voice-provider";
import { resolveOnboardingGuard } from "@/features/onboarding/guard";
import {
  OnboardingProvider,
  useOnboarding,
} from "@/features/onboarding/hooks/use-onboarding";
import {
  LocaleProvider,
} from "@/features/settings/locale-provider";
import {
  ThemeModeProvider,
  useThemeMode,
} from "@/features/settings/theme-provider";

// The native splash screen stays up until the app knows its theme, so the
// first painted frame already uses the right background color.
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
  const { isReady: isThemeReady } = useThemeMode();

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

          <Stack.Protected guard={canShowApp} redirectTo="/">
            <Stack.Screen name="coach/index" />
            <Stack.Screen name="coach/exercise" />
            <Stack.Screen name="coach/session" />
            <Stack.Screen name="coach/summary" />
            <Stack.Screen name="analysis/index" />
            <Stack.Screen name="dashboard/index" />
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

      {/* The overlay stays mounted until the theme is known, so the app never
          paints a frame with the wrong background color. */}
      <AnimatedSplashOverlay ready={isThemeReady} />
    </View>
  );
}

function ThemedApp() {
  const { mode } = useThemeMode();

  return (
    <ThemeProvider value={mode === "dark" ? DarkTheme : DefaultTheme}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <AuthProvider>
        <OnboardingProvider>
          <RootNavigator />
        </OnboardingProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <LocaleProvider>
      <ThemeModeProvider>
        <VoicePreferencesProvider>
          <ThemedApp />
        </VoicePreferencesProvider>
      </ThemeModeProvider>
    </LocaleProvider>
  );
}

const styles = {
  container: {
    flex: 1,
  } as const,
};
