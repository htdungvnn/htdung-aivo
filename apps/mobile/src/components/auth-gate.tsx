/**
 * The auth gate.
 *
 * It decides where the user lands: the tabs when a session exists, the
 * login screen otherwise. The session is read from the secure store, so
 * the gate waits for it before it renders. Otherwise a signed in user
 * would see the login screen flash on every cold start.
 */

import { Redirect, useSegments } from "expo-router";
import { useEffect, useState } from "react";

import { readSession } from "@/services/session";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const segments = useSegments();
  const [hydrated, setHydrated] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void readSession().then((session) => {
      if (cancelled) {
        return;
      }

      setSignedIn(Boolean(session));
      setHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const onLoginScreen = segments[0] === "login";

  // The gate must not redirect before the session has been read.
  if (!hydrated) {
    return null;
  }

  if (!signedIn && !onLoginScreen) {
    return <Redirect href="/login" />;
  }

  if (signedIn && onLoginScreen) {
    return <Redirect href="/" />;
  }

  return <>{children}</>;
}
