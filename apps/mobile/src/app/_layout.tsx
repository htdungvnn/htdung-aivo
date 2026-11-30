import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthGate } from '@/components/auth-gate';
import { colors } from '@/theme/colors';

SplashScreen.preventAutoHideAsync();

/**
 * The app opens on the login screen.
 *
 * `anchor` replaced `initialRouteName` in Expo Router v4. The AuthGate
 * still sends a signed in user to the tabs.
 */
export const unstable_settings = {
  anchor: 'login',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AuthGate>
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.surface },
            headerShown: false,
          }}>
          <Stack.Screen name="login" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </AuthGate>
    </ThemeProvider>
  );
}
