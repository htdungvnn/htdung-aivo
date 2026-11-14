import { describe, expect, it, vi } from "vitest";

import {
  readSessions,
  writeSessions,
} from "./session-store";
import type { SessionStorage, StoredSession } from "./session-store";

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));

vi.mock("@react-native-async-storage/async-storage", () => ({
  getItem: async () => null,
  setItem: async () => undefined,
}));

/**
 * A storage that keeps the value in memory.
 */
function createStorage(): SessionStorage {
  const values = new Map<string, string>();

  return {
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      values.set(key, value);
    },
  };
}

/**
 * A stored session.
 */
function storedSession(
  overrides: Partial<StoredSession> = {},
): StoredSession {
  return {
    sessionId: "session-1",
    upload: {
      sessionId: "session-1",
      startedAt: "2026-01-01T00:00:00.000Z",
      completedAt: "2026-01-01T00:30:00.000Z",
      durationSeconds: 1800,
      exercises: [],
      device: { platform: "ios", processingMode: "offline_mediapipe" },
    },
    status: "pending_sync",
    attempts: 0,
    lastAttemptAt: null,
    createdAt: "2026-01-01T00:30:00.000Z",
    lastError: null,
    ...overrides,
  };
}

describe("the session store", () => {
  it("stores a session that still has to be uploaded", async () => {
    const storage = createStorage();
    const { createSessionStore } = await import("./session-store");

    const store = createSessionStore(storage);

    await store.save(storedSession());

    const pending = await store.listPending();

    expect(pending).toHaveLength(1);
    expect(pending[0]!.sessionId).toBe("session-1");
  });

  it("keeps only one session per identifier", async () => {
    const storage = createStorage();
    const { createSessionStore } = await import("./session-store");

    const store = createSessionStore(storage);

    await store.save(storedSession());
    await store.save(storedSession({ status: "synced" }));

    const sessions = await store.list();

    expect(sessions).toHaveLength(1);
    expect(sessions[0]!.status).toBe("synced");
  });

  it("marks a session as synced", async () => {
    const storage = createStorage();
    const { createSessionStore } = await import("./session-store");

    const store = createSessionStore(storage);

    await store.save(storedSession());
    await store.markSynced("session-1");

    const pending = await store.listPending();

    expect(pending).toHaveLength(0);
  });

  it("records the reason of a failed upload", async () => {
    const storage = createStorage();
    const { createSessionStore } = await import("./session-store");

    const store = createSessionStore(storage);

    await store.save(storedSession());
    await store.markFailed("session-1", "No network");

    const sessions = await store.list();

    expect(sessions[0]!.status).toBe("failed");
    expect(sessions[0]!.attempts).toBe(1);
    expect(sessions[0]!.lastError).toBe("No network");
  });

  it("forgets a session", async () => {
    const storage = createStorage();
    const { createSessionStore } = await import("./session-store");

    const store = createSessionStore(storage);

    await store.save(storedSession());
    await store.remove("session-1");

    expect(await store.list()).toHaveLength(0);
  });

  it("never reads a corrupted payload", async () => {
    const storage = createStorage();

    await storage.setItem("aivo_coach_sessions", "not json");

    const sessions = await readSessions(storage);

    expect(sessions).toEqual([]);
  });

  it("drops the entries that are not sessions", async () => {
    const storage = createStorage();

    await writeSessions(storage, [
      storedSession(),
      { nonsense: true } as unknown as StoredSession,
    ]);

    const sessions = await readSessions(storage);

    expect(sessions).toHaveLength(1);
  });

  it("never stores the session token", async () => {
    const storage = createStorage();
    const { createSessionStore } = await import("./session-store");

    const store = createSessionStore(storage);

    await store.save(storedSession());

    const raw = (await storage.getItem("aivo_coach_sessions")) ?? "";

    expect(raw).not.toContain("token");
    expect(raw).not.toContain("Bearer");
  });
});
