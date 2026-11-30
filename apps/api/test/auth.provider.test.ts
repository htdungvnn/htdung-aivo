import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createAuthService } from "../src/modules/auth/auth.service";
import {
  applyMigrations,
  createRecordingEmailSender,
  resetDatabase,
  testEnv,
} from "./helpers";

/**
 * The provider verification calls out to Google and Facebook. The tests
 * stub `fetch` so the provider response is deterministic and no request
 * leaves the machine.
 */

type GoogleResponse = {
  sub: string;
  aud?: string;
  email: string;
  email_verified: boolean;
  name: string;
  picture: string;
  error_description?: string;
};

/**
 * Captures the request the provider received, so a test can assert what
 * the API sent to the provider.
 */
let lastProviderRequest: URL | null = null;

const stubGoogle = (response: Partial<GoogleResponse>) => {
  const original = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);

    if (url.includes("oauth2.googleapis.com")) {
      lastProviderRequest = new URL(url);

      return new Response(JSON.stringify(response), { status: 200 });
    }

    return original(input);
  }) as typeof globalThis.fetch;

  return () => {
    globalThis.fetch = original;
  };
};

const stubFacebook = (response: Record<string, unknown>, status = 200) => {
  const original = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);

    if (url.includes("graph.facebook.com")) {
      lastProviderRequest = new URL(url);

      return new Response(JSON.stringify(response), { status });
    }

    return original(input);
  }) as typeof globalThis.fetch;

  return () => {
    globalThis.fetch = original;
  };
};

const createService = () =>
  createAuthService({
    db: testEnv().DB,
    kv: testEnv().AUTH_OTP,
    secret: testEnv().AUTH_SECRET,
    providerConfig: {
      googleClientId: "google-client-id",
      googleClientSecret: "google-client-secret",
      facebookAppId: "facebook-app-id",
      facebookAppSecret: "facebook-app-secret",
    },
  });

describe("provider sign-in", () => {
  beforeAll(async () => {
    await applyMigrations();
  });

  beforeEach(async () => {
    await resetDatabase();

    lastProviderRequest = null;
  });

  it("creates a user from a Google credential", async () => {
    const restore = stubGoogle({
      sub: "google-1",
      email: "user@example.com",
      email_verified: true,
      name: "Nguyen Van A",
      picture: "https://example.com/a.png",
    });

    try {
      const session = await createService().signInWithProvider(
        "google",
        "valid-credential",
      );

      expect(session.user.email).toBe("user@example.com");
      expect(session.user.name).toBe("Nguyen Van A");
      expect(session.user.googleId).toBe("google-1");
    } finally {
      restore();
    }
  });

  it("rejects a credential the provider does not recognise", async () => {
    const restore = stubGoogle({ error_description: "Invalid token" });

    try {
      await expect(
        createService().signInWithProvider("google", "bad-credential"),
      ).rejects.toMatchObject({ reason: "invalid_credential" });
    } finally {
      restore();
    }
  });

  it("refuses a Google identity whose email is not verified", async () => {
    const restore = stubGoogle({
      sub: "google-2",
      email: "user@example.com",
      email_verified: false,
      name: "Someone",
      picture: "",
    });

    try {
      await expect(
        createService().signInWithProvider("google", "valid-credential"),
      ).rejects.toMatchObject({ reason: "email_not_verified" });
    } finally {
      restore();
    }
  });

  it("signs the same user in again with the same provider", async () => {
    const restore = stubGoogle({
      sub: "google-1",
      email: "user@example.com",
      email_verified: true,
      name: "Nguyen Van A",
      picture: "",
    });

    try {
      const service = createService();

      const first = await service.signInWithProvider("google", "credential");
      const second = await service.signInWithProvider("google", "credential");

      expect(second.user.id).toBe(first.user.id);
    } finally {
      restore();
    }
  });

  it("links a Google credential to an account that already owns the email", async () => {
    const restore = stubGoogle({
      sub: "google-9",
      email: "user@example.com",
      email_verified: true,
      name: "Nguyen Van A",
      picture: "",
    });

    try {
      const email = createRecordingEmailSender();
      const otpService = createAuthService({
        db: testEnv().DB,
        kv: testEnv().AUTH_OTP,
        secret: testEnv().AUTH_SECRET,
        emailSender: email.sender,
      });

      // The account is created through the email OTP flow.
      await otpService.requestOtp("user@example.com", "1.2.3.4");
      const otpSession = await otpService.verifyOtp(
        "user@example.com",
        email.sent[0].code,
        "1.2.3.4",
      );

      const session = await createService().signInWithProvider(
        "google",
        "credential",
      );

      expect(session.user.id).toBe(otpSession.user.id);
      expect(session.user.googleId).toBe("google-9");
    } finally {
      restore();
    }
  });

  it("rejects a provider that is not configured", async () => {
    const service = createAuthService({
      db: testEnv().DB,
      kv: testEnv().AUTH_OTP,
      secret: testEnv().AUTH_SECRET,
    });

    await expect(
      service.signInWithProvider("google", "credential"),
    ).rejects.toMatchObject({ reason: "provider_not_configured" });
  });

  it("rejects a provider that is missing its client secret", async () => {
    const service = createAuthService({
      db: testEnv().DB,
      kv: testEnv().AUTH_OTP,
      secret: testEnv().AUTH_SECRET,
      providerConfig: {
        googleClientId: "google-client-id",
        facebookAppId: "facebook-app-id",
        facebookAppSecret: "facebook-app-secret",
      },
    });

    // The Google client secret is missing.
    await expect(
      service.signInWithProvider("google", "credential"),
    ).rejects.toMatchObject({ reason: "provider_not_configured" });
  });

  it("rejects Facebook when its app secret is missing", async () => {
    const service = createAuthService({
      db: testEnv().DB,
      kv: testEnv().AUTH_OTP,
      secret: testEnv().AUTH_SECRET,
      providerConfig: {
        googleClientId: "google-client-id",
        googleClientSecret: "google-client-secret",
        facebookAppId: "facebook-app-id",
      },
    });

    await expect(
      service.signInWithProvider("facebook", "credential"),
    ).rejects.toMatchObject({ reason: "provider_not_configured" });
  });

  it("sends the Google client id and the client secret to the provider", async () => {
    const restore = stubGoogle({
      sub: "google-1",
      aud: "google-client-id",
      email: "user@example.com",
      email_verified: true,
      name: "Nguyen Van A",
      picture: "",
    });

    try {
      await createService().signInWithProvider("google", "credential");

      expect(lastProviderRequest?.searchParams.get("client_id")).toBe(
        "google-client-id",
      );
      expect(lastProviderRequest?.searchParams.get("client_secret")).toBe(
        "google-client-secret",
      );
    } finally {
      restore();
    }
  });

  it("rejects a Google token that belongs to another application", async () => {
    const restore = stubGoogle({
      sub: "google-1",
      aud: "another-client-id",
      email: "user@example.com",
      email_verified: true,
      name: "Nguyen Van A",
      picture: "",
    });

    try {
      await expect(
        createService().signInWithProvider("google", "credential"),
      ).rejects.toMatchObject({ reason: "invalid_credential" });
    } finally {
      restore();
    }
  });

  it("creates a user from a Facebook credential", async () => {
    const restore = stubFacebook({
      id: "facebook-1",
      email: "fb@example.com",
      name: "Nguyen Van B",
    });

    try {
      const session = await createService().signInWithProvider(
        "facebook",
        "valid-credential",
      );

      expect(session.user.email).toBe("fb@example.com");
      expect(session.user.facebookId).toBe("facebook-1");
    } finally {
      restore();
    }
  });

  it("rejects a Facebook response without an id", async () => {
    const restore = stubFacebook({ error: { message: "Bad token" } });

    try {
      await expect(
        createService().signInWithProvider("facebook", "bad-credential"),
      ).rejects.toMatchObject({ reason: "invalid_credential" });
    } finally {
      restore();
    }
  });

  it("sends the Facebook app secret proof to the provider", async () => {
    const restore = stubFacebook({
      id: "facebook-1",
      email: "fb@example.com",
      name: "Nguyen Van B",
    });

    try {
      await createService().signInWithProvider("facebook", "credential");

      expect(
        lastProviderRequest?.searchParams.get("appsecret_proof"),
      ).toBe("facebook-app-secret");
    } finally {
      restore();
    }
  });
});
