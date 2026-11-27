import { useCallback, useEffect, useState } from "react";

import type { BodyState } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { getBodyState } from "../api";

/**
 * The state of the body of the user.
 *
 * The hook owns the loading, the error and the refresh. The screen only
 * renders what the hook provides.
 */
export type CoachReadinessState = {
  /** True while the state of the body is being read. */
  isLoading: boolean;
  /** The state of the body, or `null` when the server has none yet. */
  bodyState: BodyState | null;
  /** True when the state could not be read. */
  hasError: boolean;
  /** Read the state of the body again. */
  refresh: () => void;
};

/**
 * The state of the body of the user.
 *
 * The readiness is calculated by the deterministic engine of the server, so
 * the client never decides whether the user is ready to train: it reads the
 * category the engine sent.
 */
export function useCoachReadiness(): CoachReadinessState {
  const { getToken } = useAuth();

  const [bodyState, setBodyState] = useState<BodyState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [nonce, setNonce] = useState(0);

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();

      if (!token) {
        if (active) {
          setIsLoading(false);
        }

        return;
      }

      setIsLoading(true);
      setHasError(false);

      try {
        const result = await getBodyState(token);

        if (!active) {
          return;
        }
        setBodyState(result.bodyState);
      } catch {
        if (!active) {
          return;
        }
        setHasError(true);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce]);

  return { isLoading, bodyState, hasError, refresh };
}
