import { describe, expect, it } from "vitest";

import {
  clearReturnPath,
  isAllowedReturnPath,
  readReturnPath,
  saveReturnPath,
  type ReturnPathStorage,
} from "./return-path";

/**
 * A storage that keeps the values in a map.
 */
function createStorage(): ReturnPathStorage & { values: Map<string, string> } {
  const values = new Map<string, string>();

  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

describe("isAllowedReturnPath", () => {
  it("allows the five destinations", () => {
    expect(isAllowedReturnPath("/home")).toBe(true);
    expect(isAllowedReturnPath("/plan")).toBe(true);
    expect(isAllowedReturnPath("/coach")).toBe(true);
    expect(isAllowedReturnPath("/progress")).toBe(true);
    expect(isAllowedReturnPath("/profile")).toBe(true);
  });

  it("allows a screen nested in a destination", () => {
    expect(isAllowedReturnPath("/plan/nutrition/scan")).toBe(true);
    expect(isAllowedReturnPath("/coach/session")).toBe(true);
    expect(isAllowedReturnPath("/progress/reports/weekly/42")).toBe(true);
  });

  it("refuses a path outside the app", () => {
    expect(isAllowedReturnPath("/login")).toBe(false);
    expect(isAllowedReturnPath("/onboarding")).toBe(false);
    expect(isAllowedReturnPath("/")).toBe(false);
  });

  it("refuses a path that leaves the origin", () => {
    expect(isAllowedReturnPath("//evil.example.com")).toBe(false);
    expect(isAllowedReturnPath("https://evil.example.com")).toBe(false);
    expect(isAllowedReturnPath("javascript:alert(1)")).toBe(false);
  });

  it("refuses a path that only looks like a destination", () => {
    expect(isAllowedReturnPath("/homepage")).toBe(false);
    expect(isAllowedReturnPath("/plan-evil")).toBe(false);
  });

  it("refuses an empty path", () => {
    expect(isAllowedReturnPath("")).toBe(false);
    expect(isAllowedReturnPath(null)).toBe(false);
    expect(isAllowedReturnPath(undefined)).toBe(false);
  });
});

describe("the return path", () => {
  it("remembers the screen and gives it back", async () => {
    const storage = createStorage();

    await saveReturnPath("/plan/nutrition/scan", storage);

    await expect(readReturnPath(storage)).resolves.toBe("/plan/nutrition/scan");
  });

  it("does not remember a path outside the app", async () => {
    const storage = createStorage();

    await saveReturnPath("/login", storage);

    await expect(readReturnPath(storage)).resolves.toBeNull();
  });

  it("forgets the screen", async () => {
    const storage = createStorage();

    await saveReturnPath("/coach", storage);
    await clearReturnPath(storage);

    await expect(readReturnPath(storage)).resolves.toBeNull();
  });

  it("ignores a stored path that is not allowed", async () => {
    const storage = createStorage();

    storage.values.set("aivo.return-path", "/login");

    await expect(readReturnPath(storage)).resolves.toBeNull();
  });
});