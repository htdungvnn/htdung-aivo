import { useCallback, useEffect, useState } from "react";

import type { WeeklyReportPreferences } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { getWeeklyReportPreferences, saveWeeklyReportPreferences } from "../api";

/**
 * The state of the preferences of the weekly report.
 */
export type WeeklyReportPreferencesState = {
  loadState: "loading" | "ready" | "error";
  preferences: WeeklyReportPreferences | null;
  saveState: "idle" | "saving" | "saved" | "error";
  refresh: () => void;
  save: (changes: Partial<WeeklyReportPreferences>) => Promise<void>;
};

/**
 * The preferences of the weekly report.
 *
 * The hook owns the loading, the saving and the error. The screen only
 * renders what the hook provides, so the screen stays thin.
 *
 * The hook never generates a report and never schedules a delivery: the
 * server owns the report and the delivery.
 */
export function useWeeklyReportPreferences(): WeeklyReportPreferencesState {
  const { getToken } = useAuth();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [preferences, setPreferences] =
    useState<WeeklyReportPreferences | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();

      if (!token) {
        return;
      }

      try {
        const result = await getWeeklyReportPreferences(token);

        if (!active) {
          return;
        }

        setPreferences(result);
        setLoadState("ready");
      } catch {
        if (!active) {
          return;
        }

        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce]);

  const save = useCallback(
    async (changes: Partial<WeeklyReportPreferences>) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      const current = preferences;

      if (!current) {
        return;
      }

      setSaveState("saving");

      try {
        const stored = await saveWeeklyReportPreferences(token, {
          ...current,
          ...changes,
        });

        setPreferences(stored);
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [getToken, preferences],
  );

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return { loadState, preferences, saveState, refresh, save };
}
