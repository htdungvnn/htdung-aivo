"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import {
  clearReturnPath,
  readReturnPath,
} from "@/src/features/auth/hooks/use-return-path";

/**
 * The marker the API adds to the destination of an OAuth sign-in.
 *
 * The API redirects a visitor back to the web app after a provider sign-in
 * and marks the destination, so the web app can tell a fresh sign-in from an
 * ordinary visit of the landing page.
 */
const POST_AUTH_MARKER = "isNewUser";

/**
 * Send a visitor who just signed in to the app.
 *
 * A provider sign-in returns the visitor to the origin of the web app, which
 * is the landing page. Without this the visitor would have to click a call to
 * action to reach the app they just signed in for.
 *
 * The redirect only happens for the destination the API marked. An ordinary
 * visit of the landing page keeps showing the landing page, so a signed-in
 * visitor can still read it.
 *
 * When the visitor was on their way to a screen of the app, the sign-in
 * returns them to that screen instead of to the home screen.
 *
 * @param isAuthenticated Whether the session was validated by the server.
 */
export function usePostAuthRedirect(isAuthenticated: boolean): void {
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    // The query is read from the location instead of from `useSearchParams`,
    // because a hook of Next.js would force the landing page into a
    // suspense boundary it does not need.
    const params = new URLSearchParams(window.location.search);
    if (!params.has(POST_AUTH_MARKER)) {
      return;
    }

    // The destination the visitor was trying to reach survives the trip to
    // the identity provider in the session storage of the browser.
    const destination = readReturnPath();

    clearReturnPath();

    // The app decides whether the user also has to onboard, so the landing
    // page only moves the visitor to the signed-in area.
    router.replace(destination ?? "/home");
  }, [isAuthenticated, router]);
}