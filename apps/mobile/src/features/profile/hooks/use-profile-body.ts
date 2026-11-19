import { useCallback, useEffect, useRef, useState } from "react";

import type { ProfileBodyResponse } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { getProfileBody, saveProfileBody, type ProfileBodyInput } from "../api";

/**
 * The body details of the profile.
 *
 * The hook owns the loading, the saving and the failure. The target comes
 * from the server: the hook never calculates a calorie.
 */
export function useProfileBody() {
  const { getToken } = useAuth();
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [body, setBody] = useState<ProfileBodyResponse | null>(null);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [nonce, setNonce] = useState(0);
  const saving = useRef(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoadState("loading");
      const token = await getToken();

      if (!token) {
        return;
      }

      try {
        const result = await getProfileBody(token);

        if (active) {
          setBody(result);
          setLoadState("ready");
        }
      } catch {
        if (active) {
          setLoadState("error");
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce]);

  const save = useCallback(
    async (input: ProfileBodyInput) => {
      // A second press while a request is in flight never sends a second one.
      if (saving.current) {
        return;
      }

      const token = await getToken();

      if (!token) {
        return;
      }

      saving.current = true;
      setSaveState("saving");

      try {
        setBody(await saveProfileBody(token, input));
        setSaveState("saved");
      } catch {
        setSaveState("error");
      } finally {
        saving.current = false;
      }
    },
    [getToken],
  );

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return { body, loadState, refresh, save, saveState };
}
