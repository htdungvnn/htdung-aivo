import { describe, expect, it } from "vitest";

import { readStoredLocale, writeStoredLocale } from "./locale";
import { readStoredThemeMode, writeStoredThemeMode } from "./theme";

/**
 * An in-memory storage, so the tests do not touch the native module.
 */
function createStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));

  return {
    getItem: async (key: string) => values.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe("readStoredThemeMode", () => {
  it("falls back to dark when nothing is stored", async () => {
    await expect(readStoredThemeMode(createStorage())).resolves.toBe("dark");
  });

  it("keeps a stored light theme", async () => {
    const storage = createStorage({ "aivo.theme": "light" });

    await expect(readStoredThemeMode(storage)).resolves.toBe("light");
  });

  it("falls back to dark when the stored value is corrupt", async () => {
    const storage = createStorage({ "aivo.theme": "garbage" });

    await expect(readStoredThemeMode(storage)).resolves.toBe("dark");
  });

  it("falls back to dark when the storage fails", async () => {
    const storage = {
      getItem: async () => {
        throw new Error("storage unavailable");
      },
      setItem: async () => undefined,
    };

    await expect(readStoredThemeMode(storage)).resolves.toBe("dark");
  });
});

describe("writeStoredThemeMode", () => {
  it("stores the theme on the device", async () => {
    const storage = createStorage();

    await writeStoredThemeMode("light", storage);

    await expect(readStoredThemeMode(storage)).resolves.toBe("light");
  });
});

describe("readStoredLocale", () => {
  it("falls back to Vietnamese when nothing is stored", async () => {
    await expect(readStoredLocale(createStorage())).resolves.toBe("vi");
  });

  it("keeps a stored English locale", async () => {
    const storage = createStorage({ "aivo.locale": "en" });

    await expect(readStoredLocale(storage)).resolves.toBe("en");
  });

  it("falls back to Vietnamese when the stored value is unknown", async () => {
    const storage = createStorage({ "aivo.locale": "fr" });

    await expect(readStoredLocale(storage)).resolves.toBe("vi");
  });

  it("falls back to Vietnamese when the storage fails", async () => {
    const storage = {
      getItem: async () => {
        throw new Error("storage unavailable");
      },
      setItem: async () => undefined,
    };

    await expect(readStoredLocale(storage)).resolves.toBe("vi");
  });
});

describe("writeStoredLocale", () => {
  it("stores the locale on the device", async () => {
    const storage = createStorage();

    await writeStoredLocale("en", storage);

    await expect(readStoredLocale(storage)).resolves.toBe("en");
  });
});
