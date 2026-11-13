"use client";

import { useCallback, useEffect, useState } from "react";
import type { ThemeMode } from "@aivo/theme";

import { applyThemeMode, readStoredThemeMode, writeStoredThemeMode } from "./theme";

/**
 * The theme of the Web app.
 *
 * The hook owns the current mode, applies it to the document and stores it on
 * the device. The very first render already carries the stored theme, so the
 * interface never flashes the wrong colors.
 */
export function useThemeMode(): {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
} {
  const [mode, setModeState] = useState<ThemeMode>(readStoredThemeMode);

  useEffect(() => {
    applyThemeMode(mode);
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    applyThemeMode(next);
    writeStoredThemeMode(next);
  }, []);

  return { mode, setMode };
}
