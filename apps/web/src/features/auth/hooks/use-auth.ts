import type { AuthErrorCode, AuthState, AuthUser } from "@aivo/types";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  AuthApiError,
  getSession,
  logout as logoutRequest,
  requestOtp,
  verifyOtp,
} from "../api";

export type UseAuthResult = {
  state: AuthState;
  user: AuthUser | null;
  error: AuthErrorCode | null;
  errorMessage: string | null;
  requestCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<{ isNewUser: boolean }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

/**
 * The client side authentication state.
 *
 * The state starts as `unknown`; protected content must not be rendered before
 * the session has been validated by the server.
 */
export function useAuth(): UseAuthResult {
  const [state, setState] = useState<AuthState>("unknown");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<AuthErrorCode | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setState((current) =>
      current === "authenticated" ? "authenticating" : current,
    );
    try {
      const session = await getSession();
      setUser(session.user);
      setState("authenticated");
      setError(null);
      setErrorMessage(null);
    } catch (caught) {
      setUser(null);
      setState("unauthenticated");
      // A missing or invalid session is the normal signed-out state, not an
      // error. Surfacing it would show an error banner on the login screen.
      if (caught instanceof AuthApiError && caught.code !== "SESSION_INVALID") {
        setError(caught.code);
        setErrorMessage(caught.message);
      }
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const requestCode = useCallback(async (email: string) => {
    setState("authenticating");
    setError(null);
    setErrorMessage(null);
    try {
      await requestOtp(email);
      setState((current) =>
        current === "authenticated" ? current : "unauthenticated",
      );
    } catch (caught) {
      setState("unauthenticated");
      if (caught instanceof AuthApiError) {
        setError(caught.code);
        setErrorMessage(caught.message);
      }
      throw caught;
    }
  }, []);

  const verifyCode = useCallback(async (email: string, code: string) => {
    setState("authenticating");
    setError(null);
    setErrorMessage(null);
    try {
      const result = await verifyOtp(email, code);
      setUser(result.user);
      setState("authenticated");
      return { isNewUser: result.isNewUser };
    } catch (caught) {
      setState("unauthenticated");
      if (caught instanceof AuthApiError) {
        setError(caught.code);
        setErrorMessage(caught.message);
      }
      throw caught;
    }
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
    setState("unauthenticated");
  }, []);

  return useMemo(
    () => ({
      state,
      user,
      error,
      errorMessage,
      requestCode,
      verifyCode,
      logout,
      refresh,
    }),
    [
      state,
      user,
      error,
      errorMessage,
      requestCode,
      verifyCode,
      logout,
      refresh,
    ],
  );
}
