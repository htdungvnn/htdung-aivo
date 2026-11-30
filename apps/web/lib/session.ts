/**
 * The browser session store.
 *
 * The access token lives in the local storage. It is a short lived bearer
 * token, not a long lived credential, so the browser storage is enough.
 */

const TOKEN_KEY = "aivo.auth.token";
const USER_KEY = "aivo.auth.user";

import type { AuthUser } from "@aivo/auth-client";

export type StoredSession = {
  accessToken: string;
  user: AuthUser;
};

const canUseStorage = (): boolean =>
  typeof window !== "undefined" && typeof window.localStorage !== "undefined";

export const readToken = (): string | null => {
  if (!canUseStorage()) {
    return null;
  }

  return window.localStorage.getItem(TOKEN_KEY);
};

export const readSession = (): StoredSession | null => {
  if (!canUseStorage()) {
    return null;
  }

  const token = window.localStorage.getItem(TOKEN_KEY);
  const rawUser = window.localStorage.getItem(USER_KEY);

  if (!token || !rawUser) {
    return null;
  }

  try {
    return { accessToken: token, user: JSON.parse(rawUser) as AuthUser };
  } catch {
    clearSession();

    return null;
  }
};

export const writeSession = (session: StoredSession): void => {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(TOKEN_KEY, session.accessToken);
  window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
};

export const clearSession = (): void => {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
};
