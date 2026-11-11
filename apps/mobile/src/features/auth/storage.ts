import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { SESSION_TOKEN_KEY } from "./constants";

/**
 * Secure session storage.
 *
 * The session token is a bearer credential, so it must never be written to
 * plain `AsyncStorage` or `localStorage`. On native it is kept in the device
 * keychain with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, which means it is only
 * readable while the device is unlocked and is never restored onto another
 * device from a backup.
 *
 * Web builds (and the Expo Go web preview) have no keychain. There the token
 * is kept in memory only, so a page reload signs the user out. That is
 * deliberate: it is the safest available behaviour and it keeps the
 * "no plain web storage" rule intact.
 */

/** The in-memory fallback used when no keychain is available. */
let memoryToken: string | null = null;

/** Whether a real secure store (device keychain) is available. */
function hasSecureStore(): boolean {
  return Platform.OS !== "web";
}

/**
 * Read the stored session token.
 *
 * @returns The token, or `null` when no session is stored.
 */
export async function readSessionToken(): Promise<string | null> {
  if (!hasSecureStore()) {
    return memoryToken;
  }

  try {
    return await SecureStore.getItemAsync(SESSION_TOKEN_KEY, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  } catch {
    // A corrupted or inaccessible keychain entry must not crash the app; it is
    // treated as "no session" and the user signs in again.
    return null;
  }
}

/**
 * Persist the session token in the device keychain.
 */
export async function writeSessionToken(token: string): Promise<void> {
  if (!hasSecureStore()) {
    memoryToken = token;
    return;
  }

  await SecureStore.setItemAsync(SESSION_TOKEN_KEY, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

/**
 * Remove the stored session token.
 */
export async function clearSessionToken(): Promise<void> {
  if (!hasSecureStore()) {
    memoryToken = null;
    return;
  }

  try {
    await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  } catch {
    // Nothing to delete.
  }
}

/**
 * Reset the in-memory fallback.
 *
 * Exposed for tests so each test case starts from a clean state.
 */
export function resetMemorySessionToken(): void {
  memoryToken = null;
}
