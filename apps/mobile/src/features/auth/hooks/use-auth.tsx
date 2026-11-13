import type { AuthErrorCode, AuthState, AuthUser } from "@aivo/types";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  AuthApiError,
  getSession,
  logout as logoutRequest,
  requestOtp,
  verifyOtp,
} from "../api";
import { exchangeCodeOnce } from "../exchange";
import { startOAuth, type OAuthProvider } from "../oauth";
import {
  clearSessionToken,
  readSessionToken,
  writeSessionToken,
} from "../storage";

/** The value exposed by {@link useAuth}. */
export type AuthContextValue = {
  /** The authentication state. `unknown` means the session is not validated yet. */
  state: AuthState;
  /** The authenticated user, or `null`. */
  user: AuthUser | null;
  /** The last error code, or `null`. */
  error: AuthErrorCode | null;
  /** The last error message, or `null`. */
  errorMessage: string | null;
  /** Request an OTP code for the given email address. */
  requestCode: (email: string) => Promise<void>;
  /** Verify an OTP code and start a session. */
  verifyCode: (email: string, code: string) => Promise<void>;
  /** Run the OAuth login flow for a provider. */
  signInWithProvider: (provider: OAuthProvider) => Promise<void>;
  /** Redeem a one-time deep-link code and start a session. */
  completeExchange: (code: string) => Promise<void>;
  /** Revoke the session and return to the sign-in screen. */
  logout: () => Promise<void>;
  /** Re-validate the stored session against the API. */
  refresh: () => Promise<void>;
  /** Read the session token for API calls made by other features. */
  getToken: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * The outcome of restoring a stored session.
 *
 * The restore flow never touches React state itself. It resolves to a plain
 * value that the provider applies once the asynchronous work has finished.
 */
type RestoreOutcome =
  | { status: "anonymous" }
  | { status: "authenticated"; token: string; user: AuthUser }
  | { status: "expired" }
  | { status: "failed"; code: AuthErrorCode; message: string };

/**
 * Provide the authentication state to the app.
 *
 * The provider restores an existing session on start-up and owns every
 * transition of the authentication state machine. Screens stay thin and read
 * the state through {@link useAuth}.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>("unknown");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<AuthErrorCode | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // The token is kept in a ref so the restore effect does not depend on it and
  // so the token is never rendered.
  const tokenRef = useRef<string | null>(null);
  // In-flight exchange requests, keyed by the single-use code.
  const exchangeRef = useRef(new Map<string, Promise<AuthUser>>());

  const applyError = useCallback((caught: unknown) => {
    if (caught instanceof AuthApiError) {
      setError(caught.code);
      setErrorMessage(caught.message);
      return;
    }
    setError("AUTH_INTERNAL_ERROR");
    setErrorMessage("Something went wrong. Please try again.");
  }, []);

  const restore = useCallback(async (): Promise<RestoreOutcome> => {
    const stored = await readSessionToken();
    if (!stored) {
      return { status: "anonymous" };
    }

    try {
      const session = await getSession(stored);
      return { status: "authenticated", token: stored, user: session.user };
    } catch (caught) {
      // The token is invalid, expired or revoked. Drop it and start over.
      await clearSessionToken();
      if (caught instanceof AuthApiError && caught.code !== "SESSION_INVALID") {
        return {
          status: "failed",
          code: caught.code,
          message: caught.message,
        };
      }
      return { status: "expired" };
    }
  }, []);

  const applyRestore = useCallback((outcome: RestoreOutcome) => {
    switch (outcome.status) {
      case "anonymous":
        tokenRef.current = null;
        setUser(null);
        setState("unauthenticated");
        return;
      case "authenticated":
        tokenRef.current = outcome.token;
        setUser(outcome.user);
        setState("authenticated");
        setError(null);
        setErrorMessage(null);
        return;
      case "expired":
        tokenRef.current = null;
        setUser(null);
        setState("unauthenticated");
        return;
      case "failed":
        tokenRef.current = null;
        setUser(null);
        setState("unauthenticated");
        setError(outcome.code);
        setErrorMessage(outcome.message);
        return;
    }
  }, []);

  useEffect(() => {
    void restore().then((outcome) => {
      applyRestore(outcome);
    });
  }, [applyRestore, restore]);

  const requestCode = useCallback(
    async (email: string) => {
      setState("authenticating");
      setError(null);
      setErrorMessage(null);
      try {
        await requestOtp(email);
        setState("unauthenticated");
      } catch (caught) {
        setState("unauthenticated");
        applyError(caught);
        throw caught;
      }
    },
    [applyError],
  );

  const verifyCode = useCallback(
    async (email: string, code: string) => {
      setState("authenticating");
      setError(null);
      setErrorMessage(null);
      try {
        const result = await verifyOtp(email, code);
        if (!result.token) {
          throw new AuthApiError(
            "AUTH_INTERNAL_ERROR",
            "The session could not be created.",
          );
        }
        await writeSessionToken(result.token);
        tokenRef.current = result.token;
        setUser(result.user);
        setState("authenticated");
      } catch (caught) {
        setState("unauthenticated");
        applyError(caught);
        throw caught;
      }
    },
    [applyError],
  );

  const completeExchange = useCallback(
    async (code: string) => {
      setState("authenticating");
      setError(null);
      setErrorMessage(null);
      try {
        // The same deep link is observed twice on Android: once by the browser
        // session and once by the Expo Router deep-link listener. The exchange
        // and the session lookup therefore share a single in-flight request.
        const pending = exchangeRef.current.get(code);
        const request =
          pending ??
          (async () => {
            const result = await exchangeCodeOnce(code);
            await writeSessionToken(result.token);
            tokenRef.current = result.token;
            // The exchange response only carries the token, so the session is
            // validated against the API to resolve the signed-in user.
            const session = await getSession(result.token);
            return session.user;
          })();

        exchangeRef.current.set(code, request);

        const resolvedUser = await request;
        setUser(resolvedUser);
        setState("authenticated");
      } catch (caught) {
        setState("unauthenticated");
        applyError(caught);
        throw caught;
      }
    },
    [applyError],
  );

  const signInWithProvider = useCallback(
    async (provider: OAuthProvider) => {
      setState("authenticating");
      setError(null);
      setErrorMessage(null);
      try {
        const outcome = await startOAuth(provider);
        if (outcome.type === "cancelled") {
          setState("unauthenticated");
          return;
        }
        if (outcome.type === "failed") {
          setState("unauthenticated");
          setError("OAUTH_FAILED");
          setErrorMessage(outcome.message);
          return;
        }
        await completeExchange(outcome.code);
      } catch (caught) {
        setState("unauthenticated");
        applyError(caught);
      }
    },
    [applyError, completeExchange],
  );

  const logout = useCallback(async () => {
    const token = tokenRef.current;
    tokenRef.current = null;
    setUser(null);
    setState("unauthenticated");
    if (token) {
      try {
        await logoutRequest(token);
      } catch {
        // The local session is already cleared; a failed revocation must not
        // trap the user in the app.
      }
    }
    await clearSessionToken();
  }, []);

  const refresh = useCallback(async () => {
    const outcome = await restore();
    applyRestore(outcome);
  }, [applyRestore, restore]);

  /**
   * Read the session token.
   *
   * Other features need the bearer credential to call the API. The token is
   * read from the keychain on demand instead of being kept in the context, so
   * it is never part of a rendered value or a React state.
   */
  const getToken = useCallback(async (): Promise<string | null> => {
    if (tokenRef.current) {
      return tokenRef.current;
    }
    return readSessionToken();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      user,
      error,
      errorMessage,
      requestCode,
      verifyCode,
      signInWithProvider,
      completeExchange,
      logout,
      refresh,
      getToken,
    }),
    [
      state,
      user,
      error,
      errorMessage,
      requestCode,
      verifyCode,
      signInWithProvider,
      completeExchange,
      logout,
      refresh,
      getToken,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Read the authentication state.
 *
 * @throws When used outside of an {@link AuthProvider}.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return context;
}
