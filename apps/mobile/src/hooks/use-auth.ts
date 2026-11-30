/**
 * The authentication hook.
 *
 * The screen stays thin: it calls the hook and renders what it returns.
 */

import { AuthApiError, createAuthClient } from "@aivo/auth-client";
import { useCallback, useState } from "react";

import { apiBaseUrl } from "@/services/api";
import { clearSession, readToken, writeSession } from "@/services/session";

export type AuthStatus =
  | "idle"
  | "sending"
  | "sent"
  | "verifying"
  | "signing-in"
  | "signed-in";

export type AuthErrorCode =
  | "RATE_LIMITED"
  | "OTP_INVALID"
  | "PROVIDER_UNAVAILABLE"
  | "INVALID_CREDENTIAL"
  | "NETWORK"
  | "UNKNOWN";

export class AuthFlowError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = "AuthFlowError";
    this.code = code;
  }
}

const client = createAuthClient({
  baseUrl: apiBaseUrl(),
  getToken: readToken,
});

/**
 * Maps an error from the API to a code the screen can turn into a
 * sentence. The API never returns a sentence the user reads.
 */
const toFlowError = (error: unknown): AuthFlowError => {
  if (error instanceof AuthApiError) {
    switch (error.code) {
      case "RATE_LIMITED":
        return new AuthFlowError("RATE_LIMITED", error.message);
      case "OTP_INVALID":
        return new AuthFlowError("OTP_INVALID", error.message);
      case "PROVIDER_UNAVAILABLE":
        return new AuthFlowError("PROVIDER_UNAVAILABLE", error.message);
      case "INVALID_CREDENTIAL":
        return new AuthFlowError("INVALID_CREDENTIAL", error.message);
      default:
        return new AuthFlowError("UNKNOWN", error.message);
    }
  }

  if (error instanceof TypeError) {
    return new AuthFlowError("NETWORK", "The server could not be reached.");
  }

  return new AuthFlowError("UNKNOWN", "Something went wrong.");
};

export const useAuth = () => {
  const [status, setStatus] = useState<AuthStatus>("idle");
  const [error, setError] = useState<AuthFlowError | null>(null);

  const requestOtp = useCallback(async (email: string) => {
    setStatus("sending");
    setError(null);

    try {
      await client.requestOtp(email);
      setStatus("sent");
    } catch (caught) {
      const flowError = toFlowError(caught);

      setError(flowError);
      setStatus("idle");

      throw flowError;
    }
  }, []);

  const verifyOtp = useCallback(async (email: string, code: string) => {
    setStatus("verifying");
    setError(null);

    try {
      const session = await client.verifyOtp(email, code);

      await writeSession({
        accessToken: session.accessToken,
        user: session.user,
      });

      setStatus("signed-in");
    } catch (caught) {
      const flowError = toFlowError(caught);

      setError(flowError);
      setStatus("sent");

      throw flowError;
    }
  }, []);

  const signInWithGoogle = useCallback(async (credential: string) => {
    setStatus("signing-in");
    setError(null);

    try {
      const session = await client.signInWithGoogle(credential);

      await writeSession({
        accessToken: session.accessToken,
        user: session.user,
      });

      setStatus("signed-in");
    } catch (caught) {
      const flowError = toFlowError(caught);

      setError(flowError);
      setStatus("idle");

      throw flowError;
    }
  }, []);

  const signInWithFacebook = useCallback(async (credential: string) => {
    setStatus("signing-in");
    setError(null);

    try {
      const session = await client.signInWithFacebook(credential);

      await writeSession({
        accessToken: session.accessToken,
        user: session.user,
      });

      setStatus("signed-in");
    } catch (caught) {
      const flowError = toFlowError(caught);

      setError(flowError);
      setStatus("idle");

      throw flowError;
    }
  }, []);

  const signOut = useCallback(async () => {
    await clearSession();
    setStatus("idle");
    setError(null);
  }, []);

  return {
    error,
    requestOtp,
    signInWithFacebook,
    signInWithGoogle,
    signOut,
    status,
    verifyOtp,
  };
};
