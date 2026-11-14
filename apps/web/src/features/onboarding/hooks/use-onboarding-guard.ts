"use client";

import {
  resolveOnboardingGuard,
  type OnboardingGuardResult,
  type OnboardingStateLoadState,
} from "@aivo/onboarding-content";
import { useEffect, useState } from "react";

import type { OnboardingStateResponse } from "@aivo/types";

import { useAuth } from "@/src/features/auth/hooks/use-auth";

import { getOnboardingState } from "../api";

/**
 * The onboarding state of the signed-in area of the web app.
 *
 * The server owns the onboarding state, so the hook only asks for it and
 * applies the shared guard. The rule that decides between the dashboard and
 * the onboarding lives in the shared package, so the Web and the Mobile client
 * always send a user to the same place.
 */
export function useOnboardingGuard(): OnboardingGuardResult {
  const { state: authState } = useAuth();

  const [loadState, setLoadState] = useState<OnboardingStateLoadState>(
    "loading",
  );
  const [state, setState] = useState<OnboardingStateResponse | null>(null);

  useEffect(() => {
    if (authState !== "authenticated") {
      return;
    }

    let active = true;

    void getOnboardingState()
      .then((onboarding) => {
        if (!active) {
          return;
        }
        setState(onboarding);
        setLoadState("ready");
      })
      .catch(() => {
        if (!active) {
          return;
        }
        // A failed lookup must not trap the user on a blank screen, so the
        // guard keeps the app reachable and the onboarding is offered again.
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [authState]);

  return resolveOnboardingGuard({
    isAuthenticated: authState === "authenticated",
    state,
    loadState,
  });
}
