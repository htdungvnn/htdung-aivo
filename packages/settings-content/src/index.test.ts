import { describe, expect, it } from "vitest";

import {
  NOTIFICATION_CATEGORIES,
  PRIVACY_DATA_CATEGORIES,
  PROFILE_SECTIONS,
  signInProviderLabelKey,
  USER_INFO_FIELDS,
} from "./index";

/**
 * The catalog of the settings.
 *
 * The catalog is the single source of truth of the profile navigation of the
 * two clients, so the test reads it without rendering anything.
 */
describe("the sections of the profile", () => {
  it("carries every section of the profile", () => {
    expect(PROFILE_SECTIONS.map((section) => section.id)).toEqual([
      "preferences",
      "notifications",
      "privacy",
      "integrations",
      "appearance",
      "language",
      "email",
      "subscription",
    ]);
  });

  it("never carries the same route twice", () => {
    const routes = PROFILE_SECTIONS.map((section) => section.href);

    expect(new Set(routes).size).toBe(routes.length);
  });

  it("routes every section under the profile", () => {
    for (const section of PROFILE_SECTIONS) {
      expect(section.href.startsWith("/profile/")).toBe(true);
    }
  });

  it("never carries an empty label", () => {
    for (const section of PROFILE_SECTIONS) {
      expect(section.labelKey.length).toBeGreaterThan(0);
    }
  });
});

/**
 * The rows of the information of the user.
 */
describe("the rows of the information of the user", () => {
  it("shows every piece of information the user can change", () => {
    expect(USER_INFO_FIELDS.map((field) => field.id)).toEqual([
      "goal",
      "targetWeight",
      "age",
      "physiologicalProfile",
      "height",
      "weight",
    ]);
  });

  it("never carries the same row twice", () => {
    const ids = USER_INFO_FIELDS.map((field) => field.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("points every row at a screen that exists", () => {
    for (const field of USER_INFO_FIELDS) {
      expect(field.href.startsWith("/profile/")).toBe(true);
    }
  });

  it("never carries an empty label", () => {
    for (const field of USER_INFO_FIELDS) {
      expect(field.labelKey.length).toBeGreaterThan(0);
    }
  });
});

/**
 * The categories of the notifications.
 */
describe("the categories of the notifications", () => {
  it("offers the weekly report, the only one AIVO can deliver", () => {
    const available = NOTIFICATION_CATEGORIES.filter(
      (category) => category.available,
    );

    expect(available.map((category) => category.id)).toEqual(["weeklyReport"]);
  });

  it("never repeats a category", () => {
    const ids = NOTIFICATION_CATEGORIES.map((category) => category.id);

    expect(new Set(ids).size).toBe(ids.length);
  });
});

/**
 * The categories of the sensitive data.
 */
describe("the categories of the sensitive data", () => {
  it("names every category AIVO stores", () => {
    expect(PRIVACY_DATA_CATEGORIES.map((category) => category.id)).toEqual([
      "body",
      "nutrition",
      "workouts",
      "coach",
      "reports",
    ]);
  });

  it("points every category at the place where the user manages it", () => {
    for (const category of PRIVACY_DATA_CATEGORIES) {
      expect(category.href).not.toBeNull();
    }
  });
});

/**
 * The labels of the sign-in methods.
 */
describe("the labels of the sign-in methods", () => {
  it("gives every provider its own label", () => {
    const labels = [
      signInProviderLabelKey("google"),
      signInProviderLabelKey("facebook"),
      signInProviderLabelKey("email"),
    ];

    expect(new Set(labels).size).toBe(3);
  });

  it("keeps the labels inside the settings of the dictionary", () => {
    expect(signInProviderLabelKey("google")).toMatch(/^settings\./);
  });
});
