/**
 * The auth gate.
 *
 * It decides where the user lands: the login screen when there is no
 * session, the tabs when there is one. The session is read from the secure
 * store, so the gate waits for it before it renders. Otherwise a signed in
 * user would see the login screen flash on every cold start.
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

  if (!signedIn) {
    // The app opens on the login screen. Every other route is guarded.
    return onLoginScreen ? <>{children}</> : <Redirect href="/login" />;
  }

  // A signed in user has no reason to see the login screen.
  if (onLoginScreen) {
    return <Redirect href="/" />;
  }

  return <>{children}</>;
}
