/**
 * The voice preferences of the coach.
 *
 * The provider owns the preferences of the voice. It reads the stored
 * preference once on mount and shares it with the settings screen and the
 * live session, so the coach always speaks the way the user asked.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { deviceStorage } from "@/features/settings/storage";

import {
  DEFAULT_VOICE_PREFERENCES,
  type VoicePreferences,
} from "./tracking/voice-preferences";
import {
  readVoicePreferences,
  writeVoicePreferences,
  type VoicePreferencesStorage,
} from "./storage/voice-preferences";

/** The preferences of the voice and the way to change them. */
export type VoicePreferencesContextValue = {
  preferences: VoicePreferences;
  setPreferences: (preferences: VoicePreferences) => void;
  isReady: boolean;
};

const VoicePreferencesContext = createContext<VoicePreferencesContextValue | null>(
  null,
);

/**
 * Provide the voice preferences to the app.
 *
 * The first render always uses the default preferences of the coach, so the
 * stored preferences are applied right after the mount and no screen ever
 * renders a half-configured frame.
 */
export function VoicePreferencesProvider({
  children,
  storage = deviceStorage,
}: {
  children: ReactNode;
  storage?: VoicePreferencesStorage;
}) {
  const [preferences, setPreferencesState] = useState<VoicePreferences>(
    DEFAULT_VOICE_PREFERENCES,
  );
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;

    void readVoicePreferences(storage).then((stored) => {
      if (!active) {
        return;
      }

      setPreferencesState(stored);
      setIsReady(true);
    });

    return () => {
      active = false;
    };
  }, [storage]);

  const setPreferences = useCallback(
    (next: VoicePreferences) => {
      setPreferencesState(next);
      void writeVoicePreferences(next, storage);
    },
    [storage],
  );

  const value = useMemo<VoicePreferencesContextValue>(
    () => ({ preferences, setPreferences, isReady }),
    [preferences, setPreferences, isReady],
  );

  return (
    <VoicePreferencesContext.Provider value={value}>
      {children}
    </VoicePreferencesContext.Provider>
  );
}

/**
 * The voice preferences of the coach.
 *
 * The hook reads the preferences from the provider. Outside of the provider
 * it falls back to the default preferences, so a component that is rendered
 * on its own still speaks Vietnamese.
 */
export function useVoicePreferences(): VoicePreferencesContextValue {
  const context = useContext(VoicePreferencesContext);

  if (context === null) {
    return {
      preferences: DEFAULT_VOICE_PREFERENCES,
      setPreferences: () => undefined,
      isReady: false,
    };
  }

  return context;
}
