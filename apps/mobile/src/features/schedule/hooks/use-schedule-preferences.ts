import { useCallback, useEffect, useState } from "react";

import type { SchedulePreferences } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { getSchedulePreferences, saveSchedulePreferences } from "../api";

/**
 * The state of the preferences of the schedule.
 */
export type SchedulePreferencesState = {
  loadState: "loading" | "ready" | "error";
  preferences: SchedulePreferences | null;
  saveState: "idle" | "saving" | "saved" | "error";
  refresh: () => void;
  save: (changes: Partial<SchedulePreferences>) => Promise<void>;
};

/**
 * The preferences of the schedule.
 *
 * The hook owns the loading, the saving and the error. The screen only
 * renders what the hook provides, so the screen stays thin.
 *
 * The hook never decides which window fits: the server owns the plan and
 * the free windows are a preference the user declares.
 */
export function useSchedulePreferences(): SchedulePreferencesState {
  const { getToken } = useAuth();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [preferences, setPreferences] = useState<SchedulePreferences | null>(null);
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
        const result = await getSchedulePreferences(token);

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
    async (changes: Partial<SchedulePreferences>) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setSaveState("saving");

      try {
        const stored = await saveSchedulePreferences(token, changes);

        setPreferences(stored);
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [getToken],
  );

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return { loadState, preferences, saveState, refresh, save };
}
