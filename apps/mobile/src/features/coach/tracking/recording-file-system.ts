/**
 * The file system the recorder uses.
 *
 * The recording of a session is a file on the device. It lives in the cache
 * of the app, so the system removes it when the app is removed or the cache
 * is cleared, and it is never uploaded.
 */

import { Platform } from "react-native";

/**
 * The file system the recorder reads and deletes with.
 *
 * The interface keeps the native file system out of the business logic, so
 * the recorder can be tested without a device.
 */
export type RecordingFileSystem = {
  /** Whether a file exists. */
  exists: (uri: string) => boolean;
  /** Delete a file. */
  remove: (uri: string) => void;
};

/**
 * The file system of the device.
 */
export function createDeviceFileSystem(): RecordingFileSystem {
  return {
    exists: (uri) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { File } = require("expo-file-system") as typeof import("expo-file-system");

        return new File(uri).exists;
      } catch {
        return false;
      }
    },
    remove: (uri) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { File } = require("expo-file-system") as typeof import("expo-file-system");
        const file = new File(uri);

        if (file.exists) {
          file.delete();
        }
      } catch {
        // A file that cannot be deleted is a file the system cleans up.
      }
    },
  };
}

/**
 * The file system of a platform without a native file system.
 */
export function createWebFileSystem(): RecordingFileSystem {
  return {
    exists: () => false,
    remove: () => {
      // A browser has no file to delete.
    },
  };
}

/**
 * The file system of the platform the app runs on.
 */
export function createRecordingFileSystem(): RecordingFileSystem {
  return Platform.OS === "web" ? createWebFileSystem() : createDeviceFileSystem();
}
