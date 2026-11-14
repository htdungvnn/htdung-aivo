"use client";

import { createContext, useContext, type ReactNode } from "react";

import {
  useAuth,
  type UseAuthResult,
} from "@/src/features/auth/hooks/use-auth";

import { usePostAuthRedirect } from "../hooks/use-post-auth-redirect";

/**
 * The landing page renders several calls to action, and every one of them
 * needs to know whether the visitor is already signed in.
 *
 * The auth hook performs a session request on mount, so it is called exactly
 * once here and shared through context instead of once per call to action.
 */
const LandingAuthContext = createContext<UseAuthResult | null>(null);

export function LandingAuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();

  // A visitor who just signed in with a provider comes back to the origin of
  // the web app, which is the landing page. The redirect happens here, so the
  // page reads the session exactly once.
  usePostAuthRedirect(auth.state === "authenticated");

  return (
    <LandingAuthContext.Provider value={auth}>
      {children}
    </LandingAuthContext.Provider>
  );
}

export function useLandingAuth(): UseAuthResult {
  const context = useContext(LandingAuthContext);
  if (!context) {
    throw new Error("useLandingAuth must be used inside LandingAuthProvider.");
  }
  return context;
}
