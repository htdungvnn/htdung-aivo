/**
 * The mobile session store.
 *
 * The access token is a short lived bearer token, so it is kept in the
 * secure store on a device and in the local storage on the web, where the
 * secure store has no native module.
 */

import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import type { AuthUser } from "@aivo/auth-client";

const TOKEN_KEY = "aivo.auth.token";
const USER_KEY = "aivo.auth.user";

export type StoredSession = {
  accessToken: string;
  user: AuthUser;
};

const canUseWebStorage = (): boolean =>
  Platform.OS === "web" &&
  typeof window !== "undefined" &&
  typeof window.localStorage !== "undefined";

export const readToken = async (): Promise<string | null> => {
  try {
    if (canUseWebStorage()) {
      return window.localStorage.getItem(TOKEN_KEY);
    }

    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const readSession = async (): Promise<StoredSession | null> => {
  try {
    const token = await readToken();

    if (!token) {
      return null;
    }

    const rawUser = canUseWebStorage()
      ? window.localStorage.getItem(USER_KEY)
      : await SecureStore.getItemAsync(USER_KEY);

    if (!rawUser) {
      return null;
    }

    return { accessToken: token, user: JSON.parse(rawUser) as AuthUser };
  } catch {
    await clearSession();

    return null;
  }
};

export const writeSession = async (session: StoredSession): Promise<void> => {
  try {
    if (canUseWebStorage()) {
      window.localStorage.setItem(TOKEN_KEY, session.accessToken);
      window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));

      return;
    }

    await SecureStore.setItemAsync(TOKEN_KEY, session.accessToken);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(session.user));
  } catch {
    // The session is still usable for this run even when it cannot be
    // persisted, so a storage failure must not break the sign-in.
  }
};

export const clearSession = async (): Promise<void> => {
  try {
    if (canUseWebStorage()) {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(USER_KEY);

      return;
    }

    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  } catch {
    // Nothing to do: the session is already gone.
  }
};
