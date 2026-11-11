import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/features/auth/hooks/use-auth';

SplashScreen.preventAutoHideAsync();

/**
 * The root navigator.
 *
 * The signed-in area and the sign-in area are mutually exclusive. Protected
 * content is never rendered before the stored session has been validated by
 * the API, so the initial state blocks the whole navigator until the session
 * check finishes.
 */
function RootNavigator() {
  const { state } = useAuth();
  const isResolved = state !== 'unknown';
  const isAuthenticated = state === 'authenticated';

  return (
    <View style={styles.container}>
      {isResolved ? (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={isAuthenticated} redirectTo="/login">
            <Stack.Screen name="(tabs)" />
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
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = {
  container: {
    flex: 1,
  } as const,
};
