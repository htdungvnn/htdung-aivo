import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { View } from "react-native";

import { AuthProvider, useAuth } from "@/features/auth/hooks/use-auth";
import { useReturnPath } from "@/features/auth/hooks/use-return-path";
import { isAllowedReturnPath } from "@/features/auth/return-path";
import { VoicePreferencesProvider } from "@/features/coach/voice-provider";
import { resolveOnboardingGuard } from "@/features/onboarding/guard";
import { canResumeOnboarding } from "@/features/onboarding/resume";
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
import { useBrandFont } from "@/hooks/use-brand-font";
import { flowScreenOptions } from "@/features/navigation/motion";
import { useStackScreenOptions } from "@/features/navigation/use-stack-screen-options";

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
  const isBrandFontReady = useBrandFont();
  const { remember } = useReturnPath();
  const pathname = usePathname();
  const deepLink = useRef<string | null>(null);
  const stackOptions = useStackScreenOptions();

  // The native splash screen stays up until the app knows its theme, so the
  // first painted frame already uses the right background color. The app does
  // not paint a logo of its own on top of it: the native splash is already
  // the mark of AIVO, and a second overlay only delayed the interface.
  useEffect(() => {
    if (isThemeReady && isBrandFontReady) {
      void SplashScreen.hideAsync();
    }
  }, [isBrandFontReady, isThemeReady]);

  const isResolved = state !== "unknown";
  const isAuthenticated = state === "authenticated";

  // A deep link into a protected screen must survive the sign-in, so the
  // screen the user wanted is remembered before the guard sends them to the
  // sign-in screen. The path is captured while it is still the current one.
  useEffect(() => {
    if (deepLink.current === null && isAllowedReturnPath(pathname)) {
      deepLink.current = pathname;
    }
  }, [pathname]);

  useEffect(() => {
    if (state === "unauthenticated" && deepLink.current) {
      void remember(deepLink.current);
    }
  }, [remember, state]);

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
        // The sign in, the onboarding and the signed-in area replace each
        // other, so they fade into one another instead of being pushed.
        <Stack screenOptions={stackOptions}>
          <Stack.Protected
            guard={canShowApp}
            redirectTo={needsOnboarding ? "/onboarding" : "/login"}
          >
            <Stack.Screen name="(tabs)" options={flowScreenOptions()} />
          </Stack.Protected>

          {/* The screens of the signed-in area live inside the destinations of
              the tab bar. They are pushed on the stack of their destination, so
              they are not registered in the root stack: a screen that is
              registered here would be hoisted out of its tab and lose its
              place in the navigation of the destination. */}
          {/* The onboarding stays open until it is completed, so a user who
              chose "continue later" can come back to it from the app. */}
          <Stack.Protected
            guard={isAuthenticated && canResumeOnboarding(onboardingState)}
            redirectTo="/home"
          >
            <Stack.Screen name="(onboarding)" options={flowScreenOptions()} />
          </Stack.Protected>

          <Stack.Protected guard={!isAuthenticated} redirectTo="/home">
            <Stack.Screen name="(auth)" options={flowScreenOptions()} />
          </Stack.Protected>

          {/*
            The information of the user opens from the button at the top right
            of every page that carries a row of tabs, so it belongs to no
            single destination. It lives in the root stack for that reason:
            a screen of the root stack is pushed above the tab bar, and the
            user returns to the tab they came from.
          */}
          <Stack.Protected guard={isAuthenticated} redirectTo="/home">
            <Stack.Screen name="user-info" options={flowScreenOptions()} />
          </Stack.Protected>

          <Stack.Screen name="auth/callback" />
        </Stack>
      ) : null}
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
