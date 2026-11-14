import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import type { WorkoutSessionUpload } from "../api";

/**
 * The local store of the workout sessions.
 *
 * A session that was measured without a network connection is stored on the
 * device and uploaded later. The store never holds the session token: only
 * the metrics of the session, which the user produced themselves.
 */

/** The key under which the sessions are stored. */
export const SESSION_STORE_KEY = "aivo_coach_sessions";

/** The lifecycle of a stored session. */
export type StoredSessionStatus =
  | "pending_sync"
  | "synced"
  | "failed";

/** A session that was measured on the device. */
export type StoredSession = {
  /** The identifier of the session. It makes the upload idempotent. */
  sessionId: string;
  /** The payload the API accepts. */
  upload: WorkoutSessionUpload;
  status: StoredSessionStatus;
  /** How many times the upload was attempted. */
  attempts: number;
  /** The moment of the last attempt. */
  lastAttemptAt: string | null;
  /** The moment the session was stored. */
  createdAt: string;
  /** The reason of the last failure. */
  lastError: string | null;
};

/**
 * The storage the store reads and writes.
 */
export type SessionStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

/**
 * The storage of the browser.
 */
const webStorage: SessionStorage = {
  async getItem(key) {
    if (typeof window === "undefined") {
      return null;
    }

    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItem(key, value) {
    if (typeof window === "undefined") {
      return;
    }

    try {
      window.localStorage.setItem(key, value);
    } catch {
      // A browser in private mode can refuse to write. The session then stays
      // in memory and the user is asked to upload it again.
    }
  },
};

/**
 * The storage of the native app.
 */
const nativeStorage: SessionStorage = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
};

/**
 * The storage of the device the app runs on.
 */
export const sessionStorage: SessionStorage =
  Platform.OS === "web" ? webStorage : nativeStorage;

/**
 * The store of the workout sessions.
 */
export type SessionStore = {
  /** Store a session that still has to be uploaded. */
  save(session: StoredSession): Promise<void>;
  /** The sessions that still have to be uploaded. */
  listPending(): Promise<StoredSession[]>;
  /** Every stored session, most recent first. */
  list(): Promise<StoredSession[]>;
  /** Mark a session as uploaded. */
  markSynced(sessionId: string): Promise<void>;
  /** Mark a session as failed, with the reason. */
  markFailed(sessionId: string, reason: string): Promise<void>;
  /** Forget a session. */
  remove(sessionId: string): Promise<void>;
};

/**
 * Read the stored sessions.
 *
 * A corrupted payload must not crash the app: the sessions that cannot be
 * read are dropped.
 */
export async function readSessions(
  storage: SessionStorage,
): Promise<StoredSession[]> {
  const raw = await storage.getItem(SESSION_STORE_KEY);

  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (session): session is StoredSession =>
        typeof session === "object" &&
        session !== null &&
        typeof (session as StoredSession).sessionId === "string",
    );
  } catch {
    return [];
  }
}

/**
 * Write the stored sessions.
 */
export async function writeSessions(
  storage: SessionStorage,
  sessions: StoredSession[],
): Promise<void> {
  await storage.setItem(SESSION_STORE_KEY, JSON.stringify(sessions));
}

/**
 * Create the store of the workout sessions.
 */
export function createSessionStore(
  storage: SessionStorage = sessionStorage,
): SessionStore {
  const update = async (
    sessionId: string,
    change: (session: StoredSession) => StoredSession,
  ): Promise<void> => {
    const sessions = await readSessions(storage);

    await writeSessions(
      storage,
      sessions.map((session) =>
        session.sessionId === sessionId ? change(session) : session,
      ),
    );
  };

  return {
    async save(session: StoredSession): Promise<void> {
      const sessions = await readSessions(storage);
      const existing = sessions.filter(
        (candidate) => candidate.sessionId !== session.sessionId,
      );

      await writeSessions(storage, [session, ...existing]);
    },

    async listPending(): Promise<StoredSession[]> {
      const sessions = await readSessions(storage);

      return sessions.filter((session) => session.status === "pending_sync");
    },

    async list(): Promise<StoredSession[]> {
      return readSessions(storage);
    },

    async markSynced(sessionId: string): Promise<void> {
      await update(sessionId, (session) => ({
        ...session,
        status: "synced",
        lastAttemptAt: new Date().toISOString(),
        lastError: null,
      }));
    },

    async markFailed(sessionId: string, reason: string): Promise<void> {
      await update(sessionId, (session) => ({
        ...session,
        status: "failed",
        attempts: session.attempts + 1,
        lastAttemptAt: new Date().toISOString(),
        lastError: reason,
      }));
    },

    async remove(sessionId: string): Promise<void> {
      const sessions = await readSessions(storage);

      await writeSessions(
        storage,
        sessions.filter((session) => session.sessionId !== sessionId),
      );
    },
  };
}
