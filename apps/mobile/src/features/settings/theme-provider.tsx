/**
 * The theme provider of the Mobile app.
 *
 * The provider owns the theme of the app. It reads the stored preference once
 * on mount and shares it with every screen, so no screen has to wait for its
 * own read and no screen can paint a frame with the wrong theme.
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

import { DEFAULT_THEME_MODE, type ThemeMode } from "@aivo/theme";

import { deviceStorage } from "./storage";
import {
  readStoredThemeMode,
  writeStoredThemeMode,
  type ThemeStorage,
} from "./theme";

/** The theme of the app and the way to change it. */
export type ThemeModeContextValue = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isReady: boolean;
};

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

export function ThemeModeProvider({
  children,
  storage = deviceStorage,
}: {
  children: ReactNode;
  storage?: ThemeStorage;
}) {
  const [mode, setModeState] = useState<ThemeMode>(DEFAULT_THEME_MODE);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;

    void readStoredThemeMode(storage).then((stored) => {
      if (!active) {
        return;
      }
      setModeState(stored);
      setIsReady(true);
    });

    return () => {
      active = false;
    };
  }, [storage]);

  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next);
      void writeStoredThemeMode(next, storage);
    },
    [storage],
  );

  const value = useMemo(
    () => ({ mode, setMode, isReady }),
    [mode, setMode, isReady],
  );

  return (
    <ThemeModeContext.Provider value={value}>
      {children}
    </ThemeModeContext.Provider>
  );
}

/**
 * The theme of the app.
 *
 * The hook must be used inside the `ThemeModeProvider`.
 */
export function useThemeMode(): ThemeModeContextValue {
  const value = useContext(ThemeModeContext);

  if (!value) {
    throw new Error("useThemeMode must be used inside a ThemeModeProvider");
  }

  return value;
}
