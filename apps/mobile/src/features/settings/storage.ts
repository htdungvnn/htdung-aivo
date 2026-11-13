/**
 * The device storage of the Mobile app.
 *
 * The preferences of the app live on the device only. On iOS and Android the
 * storage is `AsyncStorage`; in the browser it is `localStorage`, so the Expo
 * web build of the app behaves like the native one.
 */

import { Platform } from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import type { LocaleStorage } from "./locale";
import type { ThemeStorage } from "./theme";

/** The storage of the browser. */
const webStorage: LocaleStorage & ThemeStorage = {
  getItem: async (key: string) => {
    if (typeof window === "undefined") {
      return null;
    }
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string) => {
    if (typeof window === "undefined") {
      return;
    }
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // A browser in private mode can refuse to write. The preference then
      // simply does not survive a reload.
    }
  },
};

/** The storage of the native app. */
const nativeStorage: LocaleStorage & ThemeStorage = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
};

/**
 * The storage of the device the app runs on.
 *
 * The browser has no native module for `AsyncStorage`, so the web build uses
 * `localStorage` instead.
 */
export const deviceStorage: LocaleStorage & ThemeStorage =
  Platform.OS === "web" ? webStorage : nativeStorage;
