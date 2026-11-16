import { useCallback, useEffect, useState } from "react";

import { sessionView, sessionViews, type SessionView } from "@aivo/coach-content";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import { getWorkoutSession, listWorkoutSessions } from "../api";

/**
 * The state of the sessions of the user.
 */
export type WorkoutSessionsState = {
  loadState: "loading" | "ready" | "error";
  sessions: SessionView[];
  errorMessage: string | null;
  refresh: () => void;
};

/**
 * The workout sessions of the user.
 *
 * The hook owns the loading, the error and the refresh. The screen only
 * renders what the hook provides.
 */
export function useWorkoutSessions(): WorkoutSessionsState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [sessions, setSessions] = useState<SessionView[]>([]);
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
        const result = await listWorkoutSessions(token);

        if (!active) {
          return;
        }
        setSessions(sessionViews(result));
        setLoadState("ready");
      } catch (caught) {
        if (!active) {
          return;
        }
        setErrorMessage(failureMessage(caught, "coach.session.detailFailed"));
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

  return { loadState, sessions, errorMessage, refresh };
}

/**
 * The state of one workout session.
 */
export type WorkoutSessionState = {
  loadState: "loading" | "ready" | "error";
  session: SessionView | null;
  errorMessage: string | null;
  refresh: () => void;
};

/**
 * One workout session of the user.
 *
 * The hook reads the session from the server. The client never recomputes a
 * number of the session: the summary the server derived is the truth.
 */
export function useWorkoutSession(sessionId: string): WorkoutSessionState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [session, setSession] = useState<SessionView | null>(null);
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
        const result = await getWorkoutSession(token, sessionId);

        if (!active) {
          return;
        }
        setSession(sessionView(result));
        setLoadState("ready");
      } catch (caught) {
        if (!active) {
          return;
        }
        setErrorMessage(failureMessage(caught, "coach.session.detailFailed"));
        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [sessionId, getToken, nonce, failureMessage]);

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return { loadState, session, errorMessage, refresh };
}
