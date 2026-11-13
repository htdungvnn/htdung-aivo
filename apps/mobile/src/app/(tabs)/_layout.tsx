import AppTabs from "@/components/app-tabs";

/**
 * The signed-in area of the app.
 *
 * `AppTabs` resolves to the native tab bar on iOS and Android and to the
 * Expo Router web tabs on web.
 */
export default function TabsLayout() {
  return <AppTabs />;
}
