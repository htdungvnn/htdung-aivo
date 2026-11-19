import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getProfileBody,
  ProfileApiError,
  saveProfileBody,
} from "@/features/profile/api";

function read(path: string): string {
  return readFileSync(join(process.cwd(), path), "utf8");
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const BODY = {
  age: 30,
  physiologicalProfile: "FEMALE",
  heightCm: 165,
  weightKg: 60,
  units: "METRIC",
  nutrition: null,
  hasPlan: false,
};

describe("the body details client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads the body details with the bearer token", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(BODY),
    );

    const result = await getProfileBody("tok");
    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/profile\/body$/);
    expect(init.headers).toMatchObject({ authorization: "Bearer tok" });
    expect(result.age).toBe(30);
  });

  it("saves the four details with a PUT", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(BODY),
    );
    const input = {
      age: 30,
      physiologicalProfile: "FEMALE" as const,
      heightCm: 165,
      weightKg: 60,
    };

    await saveProfileBody("tok", input);
    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/profile\/body$/);
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body as string)).toEqual(input);
  });

  it("throws a typed error with the code of the API", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        { error: { code: "PROFILE_NOT_FOUND", message: "No profile." } },
        404,
      ),
    );

    const failure = await getProfileBody("tok").catch((e: unknown) => e);

    expect(failure).toBeInstanceOf(ProfileApiError);
    expect((failure as ProfileApiError).code).toBe("PROFILE_NOT_FOUND");
  });

  it("falls back to a generic error for an unreadable failure", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response("boom", { status: 500 }),
    );

    const failure = await saveProfileBody("tok", {
      age: 30,
      physiologicalProfile: "MALE",
      heightCm: 170,
      weightKg: 70,
    }).catch((e: unknown) => e);

    expect((failure as ProfileApiError).code).toBe("PROFILE_INTERNAL_ERROR");
  });
});

describe("the body details screen", () => {
  const screen = read("src/features/profile/screens/body-info-screen.tsx");

  it("converts the displayed values with measurementField", () => {
    expect(screen).toMatch(/measurementField\("HEIGHT"/);
    expect(screen).toMatch(/measurementField\("WEIGHT"/);
    expect(screen).toMatch(/fromDisplay\(/);
    expect(screen).toMatch(/toDisplay\(/);
  });

  it("disables the save while incomplete, invalid or saving", () => {
    expect(screen).toMatch(/const canSave = !incomplete && !invalid && !saving/);
    expect(screen).toMatch(/disabled=\{!canSave\}/);
  });

  it("never renders the raw message of a failure", () => {
    expect(screen).not.toMatch(/\.message/);
    expect(screen).toMatch(/settings\.body\.saveFailed/);
  });

  it("does not send a second request while one is in flight", () => {
    expect(read("src/features/profile/hooks/use-profile-body.ts")).toMatch(
      /saving\.current/,
    );
  });

  it("has a route and a link from the empty nutrition target", () => {
    expect(
      read("src/app/(tabs)/profile/body/index.tsx"),
    ).toMatch(/BodyInfoScreen/);
    expect(
      read("src/features/nutrition/screens/nutrition-home-screen.tsx"),
    ).toMatch(/router\.push\("\/profile\/body"\)/);
  });
});
