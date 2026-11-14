import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useCallback } from "react";

import {
  clearReturnPath,
  readReturnPath,
  saveReturnPath,
} from "@/features/auth/return-path";

/**
 * The return path of the app.
 *
 * The hook remembers the screen a deep link pointed at and sends the user
 * back to it after the sign-in, instead of to the home screen. The path is
 * checked against the destinations of the app before it is used.
 */
export function useReturnPath() {
  const router = useRouter();

  /**
   * Remember the screen the user was on.
   */
  const remember = useCallback(async (path: string | null | undefined) => {
    saveReturnPath(path, AsyncStorage);
  }, []);

  /**
   * Go to the screen the user was on, or to the home screen.
   */
  const goToReturnPath = useCallback(async () => {
    const stored = await readReturnPath(AsyncStorage);

    if (!stored) {
      router.replace("/home");

      return;
    }

    await clearReturnPath(AsyncStorage);
    router.replace(stored as never);
  }, [router]);

  return { remember, goToReturnPath };
}