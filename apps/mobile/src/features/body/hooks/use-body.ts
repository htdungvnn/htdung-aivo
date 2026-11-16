import type { BodyMeasurement } from "@aivo/types";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import { createBodyMeasurement, listBodyMeasurements } from "../api";

/**
 * The state of the weight history.
 */
export type BodyHistoryState = {
  loadState: "loading" | "ready" | "error";
  measurements: BodyMeasurement[];
  errorMessage: string | null;
  refresh: () => void;
};

/**
 * The history of the weight of the user.
 *
 * The hook owns the loading, the error and the refresh. The screen only
 * renders what the hook provides.
 */
export function useBodyHistory(): BodyHistoryState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();
      if (!token) {
        return;
      }

      try {
        const result = await listBodyMeasurements(token, { limit: 30 });

        if (!active) {
          return;
        }
        setMeasurements(result);
        setLoadState("ready");
      } catch (caught) {
        if (!active) {
          return;
        }
        setErrorMessage(failureMessage(caught, "body.loadFailed"));
        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce, failureMessage]);

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return { loadState, measurements, errorMessage, refresh };
}

/**
 * Store a measurement of the body.
 *
 * The hook owns the state of the form: the pending state, the success and the
 * failure. The screen renders them and never talks to the API directly.
 */
export function useSaveBodyMeasurement(): {
  isSaving: boolean;
  saved: boolean;
  errorMessage: string | null;
  save: (input: {
    weightKg: number;
    measuredAt: string;
    bodyFatPercent?: number;
    waistCm?: number;
  }) => Promise<boolean>;
  reset: () => void;
} {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const save = useCallback(
    async (input: {
      weightKg: number;
      measuredAt: string;
      bodyFatPercent?: number;
      waistCm?: number;
    }) => {
      const token = await getToken();
      if (!token) {
        return false;
      }

      setIsSaving(true);
      setSaved(false);
      setErrorMessage(null);

      try {
        await createBodyMeasurement(token, input);
        setSaved(true);
        return true;
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "body.saveFailed"));
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [getToken, failureMessage],
  );

  const reset = useCallback(() => {
    setSaved(false);
    setErrorMessage(null);
  }, []);

  return { isSaving, saved, errorMessage, save, reset };
}
