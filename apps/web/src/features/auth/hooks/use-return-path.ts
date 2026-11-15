"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * The query that carries the destination a visitor was trying to reach.
 */
export const RETURN_PATH_QUERY = "redirect";

/**
 * The key the return path is stored under.
 *
 * The path is kept in the session storage of the browser, so it survives the
 * trip to the identity provider and comes back with the same tab. It never
 * leaves the origin of the app.
 */
const RETURN_PATH_STORAGE_KEY = "aivo:return-path";

/**
 * The paths a visitor may be returned to after the authentication.
 *
 * The list holds the destinations of the app. A destination that is not in
 * the list is never used, so a crafted link cannot send a signed-in user to
 * another origin.
 */
const ALLOWED_RETURN_PATHS = [
  "/home",
  "/plan",
  "/coach",
  "/meals",
  "/progress",
  "/profile",
] as const;

/**
 * Check whether a path may be used as a return path.
 *
 * The check is a prefix match on the six destinations, so a nested screen
 * such as `/progress/reports/weekly/report-42` is allowed, while a path that
 * leaves the app is not.
 *
 * @param path The untrusted path.
 */
export function isAllowedReturnPath(path: string | null | undefined): boolean {
  if (!path) {
    return false;
  }

  // A path that starts with a protocol or with `//` leaves the origin of the
  // app, so it is never allowed.
  if (!path.startsWith("/") || path.startsWith("//")) {
    return false;
  }

  return ALLOWED_RETURN_PATHS.some(
    (allowed) => path === allowed || path.startsWith(`${allowed}/`),
  );
}

/**
 * Remember the destination a visitor was trying to reach.
 *
 * @param path The untrusted path.
 */
export function saveReturnPath(path: string | null | undefined): void {
  if (!isAllowedReturnPath(path)) {
    return;
  }

  try {
    window.sessionStorage.setItem(RETURN_PATH_STORAGE_KEY, path as string);
  } catch {
    // A browser that refuses the session storage still signs the visitor in;
    // the destination is simply not restored.
  }
}

/**
 * Read the remembered destination.
 */
export function readReturnPath(): string | null {
  try {
    const stored = window.sessionStorage.getItem(RETURN_PATH_STORAGE_KEY);

    return isAllowedReturnPath(stored) ? stored : null;
  } catch {
    return null;
  }
}

/**
 * Forget the remembered destination.
 */
export function clearReturnPath(): void {
  try {
    window.sessionStorage.removeItem(RETURN_PATH_STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/**
 * The destination a visitor was trying to reach.
 *
 * The hook reads the `redirect` query of the current route and remembers it,
 * so the destination survives the trip to the identity provider. The value is
 * validated against the allowlist of the app, so a crafted link can never
 * send a user to another origin after the sign-in.
 */
export function useReturnPath(): {
  /** The destination the visitor was trying to reach, when there is one. */
  returnPath: string | null;
  /** Send the visitor to the destination, or to Home when there is none. */
  goToReturnPath: () => void;
} {
  const router = useRouter();
  const [returnPath, setReturnPath] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const candidate = params.get(RETURN_PATH_QUERY);

    if (isAllowedReturnPath(candidate)) {
      saveReturnPath(candidate);
      setReturnPath(candidate);

      return;
    }

    setReturnPath(readReturnPath());
  }, []);

  const goToReturnPath = useCallback(() => {
    const destination = readReturnPath();

    clearReturnPath();
    router.replace(destination ?? "/home");
  }, [router]);

  return { returnPath, goToReturnPath };
}