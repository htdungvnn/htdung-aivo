import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SESSION_TOKEN_KEY } from "./constants";
import {
  clearSessionToken,
  readSessionToken,
  writeSessionToken,
} from "./storage";

const secureStore = {
  getItemAsync: vi.fn(),
  setItemAsync: vi.fn(),
  deleteItemAsync: vi.fn(),
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: "WHEN_UNLOCKED_THIS_DEVICE_ONLY",
};

vi.mock("expo-secure-store", () => ({
  get WHEN_UNLOCKED_THIS_DEVICE_ONLY() {
    return secureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY;
  },
  getItemAsync: (...args: unknown[]) => secureStore.getItemAsync(...args),
  setItemAsync: (...args: unknown[]) => secureStore.setItemAsync(...args),
  deleteItemAsync: (...args: unknown[]) => secureStore.deleteItemAsync(...args),
}));

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));

describe("session storage", () => {
  beforeEach(() => {
    secureStore.getItemAsync.mockReset();
    secureStore.setItemAsync.mockReset();
    secureStore.deleteItemAsync.mockReset();
    secureStore.getItemAsync.mockResolvedValue(null);
    secureStore.setItemAsync.mockResolvedValue(undefined);
    secureStore.deleteItemAsync.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("stores the session token with a device-only keychain accessibility", async () => {
    await writeSessionToken("session-token");

    expect(secureStore.setItemAsync).toHaveBeenCalledTimes(1);
    const [key, value, options] = secureStore.setItemAsync.mock.calls[0];
    expect(key).toBe(SESSION_TOKEN_KEY);
    expect(value).toBe("session-token");
    expect(options).toEqual({
      keychainAccessible: "WHEN_UNLOCKED_THIS_DEVICE_ONLY",
    });
  });

  it("reads the session token from the keychain", async () => {
    secureStore.getItemAsync.mockResolvedValue("session-token");

    await expect(readSessionToken()).resolves.toBe("session-token");
    expect(secureStore.getItemAsync.mock.calls[0][1]).toEqual({
      keychainAccessible: "WHEN_UNLOCKED_THIS_DEVICE_ONLY",
    });
  });

  it("returns null when no session is stored", async () => {
    await expect(readSessionToken()).resolves.toBeNull();
  });

  it("treats an unreadable keychain entry as no session", async () => {
    secureStore.getItemAsync.mockRejectedValue(
      new Error("keychain unavailable"),
    );

    await expect(readSessionToken()).resolves.toBeNull();
  });

  it("removes the session token on sign out", async () => {
    await clearSessionToken();

    expect(secureStore.deleteItemAsync).toHaveBeenCalledWith(
      SESSION_TOKEN_KEY,
      {
        keychainAccessible: "WHEN_UNLOCKED_THIS_DEVICE_ONLY",
      },
    );
  });

  it("never falls back to plain storage when the keychain fails", async () => {
    secureStore.setItemAsync.mockRejectedValue(
      new Error("keychain unavailable"),
    );

    await expect(writeSessionToken("session-token")).rejects.toThrow(
      "keychain unavailable",
    );
    expect(secureStore.setItemAsync).toHaveBeenCalledTimes(1);
  });
});
