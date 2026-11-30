import { useSyncExternalStore } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * To support static rendering, this value needs to be re-calculated on the client side for web
 */

/**
 * The hydration state.
 *
 * The server renders the light scheme, because it cannot know the user
 * preference. The client knows it, so the store reports the client value
 * once the page is hydrated.
 */
const hydrationStore = {
  subscribe: (onChange: () => void): (() => void) => {
    if (typeof window === 'undefined') {
      return () => undefined;
    }

    // The store has no event to listen to, so the subscription only exists
    // to keep the snapshot stable between the server and the client.
    void onChange;

    return () => undefined;
  },
  getSnapshot: (): boolean => true,
  getServerSnapshot: (): boolean => false,
};

export function useColorScheme() {
  const hasHydrated = useSyncExternalStore(
    hydrationStore.subscribe,
    hydrationStore.getSnapshot,
    hydrationStore.getServerSnapshot,
  );

  const colorScheme = useRNColorScheme();

  if (hasHydrated) {
    return colorScheme;
  }

  return 'light';
}
