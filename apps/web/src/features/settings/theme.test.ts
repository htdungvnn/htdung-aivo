import { beforeEach, describe, expect, it } from "vitest";

import {
  applyThemeMode,
  readStoredThemeMode,
  THEME_STORAGE_KEY,
  writeStoredThemeMode,
} from "./theme";

describe("the stored theme", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = "";
    document.documentElement.style.colorScheme = "";
  });

  it("is dark when nothing is stored", () => {
    expect(readStoredThemeMode()).toBe("dark");
  });

  it("returns the stored mode", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");

    expect(readStoredThemeMode()).toBe("light");
  });

  it("falls back to dark for a corrupt value", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "garbage");

    expect(readStoredThemeMode()).toBe("dark");
  });

  it("stores the mode under the shared key", () => {
    writeStoredThemeMode("light");

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(readStoredThemeMode()).toBe("light");
  });
});

describe("applyThemeMode", () => {
  it("adds the dark class in the dark theme", () => {
    applyThemeMode("dark");

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("removes the dark class in the light theme", () => {
    document.documentElement.classList.add("dark");

    applyThemeMode("light");

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });
});
