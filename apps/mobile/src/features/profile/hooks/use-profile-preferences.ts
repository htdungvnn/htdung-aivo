import { useCallback, useEffect, useState } from "react";

import type { ProfilePreferencesResponse } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import {
  getProfilePreferences,
  saveProfilePreferences,
  type ProfilePreferencesInput,
} from "../api";

/**
 * The state of the preferences of the profile.
 */
export type ProfilePreferencesState = {
  loadState: "loading" | "ready" | "error";
  preferences: ProfilePreferencesResponse | null;
  saveState: "idle" | "saving" | "saved" | "error";
  refresh: () => void;
  save: (changes: ProfilePreferencesInput) => Promise<void>;
};

/**
 * The preferences of the profile.
 *
 * The hook owns the loading, the saving and the error. The screen only
 * renders what the hook provides, so the screen stays thin.
 *
 * The hook never calculates a weight and never converts a unit: the server
 * owns the numbers and the unit system.
 */
export function useProfilePreferences(): ProfilePreferencesState {
  const { getToken } = useAuth();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [preferences, setPreferences] =
    useState<ProfilePreferencesResponse | null>(null);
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
        const result = await getProfilePreferences(token);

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
    async (changes: ProfilePreferencesInput) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setSaveState("saving");

      try {
        const stored = await saveProfilePreferences(token, changes);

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
