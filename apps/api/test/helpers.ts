/**
 * Shared test setup.
 *
 * The tests run inside the Workers runtime, so D1 and KV are the real
 * bindings. The migrations are applied once per test file and the data is
 * reset between the tests.
 */

import { applyD1Migrations, env } from "cloudflare:test";
import { inject } from "vitest";

import type { AuthBindings } from "../src/modules/auth/auth.types";

export const TEST_SECRET = "test-secret-value-for-auth-tokens";

type D1Migration = {
  name: string;
  queries: string[];
};

/**
 * The migrations are read in Node by the global setup and handed to the
 * worker runtime through the Vitest context.
 */
const migrations = (): D1Migration[] =>
  (inject as (key: string) => D1Migration[])("d1Migrations");

let applied = false;

export const applyMigrations = async (): Promise<void> => {
  if (applied) {
    return;
  }

  await applyD1Migrations(env.DB, migrations());
  applied = true;
};

export const resetDatabase = async (): Promise<void> => {
  await env.DB.exec("DELETE FROM users;");
};

export const resetKv = async (): Promise<void> => {
  const { keys } = await env.AUTH_OTP.list();

  await Promise.all(keys.map((key: { name: string }) => env.AUTH_OTP.delete(key.name)));
};

export const testEnv = (): AuthBindings =>
  ({
    DB: env.DB,
    AUTH_OTP: env.AUTH_OTP,
    AUTH_SECRET: TEST_SECRET,
  }) as unknown as AuthBindings;

/**
 * Records the emails that would have been delivered.
 *
 * The OTP code is hashed before it is stored in KV, so the plaintext only
 * exists at the moment the email is sent. Recording the send is therefore
 * the only way a test can read the code.
 */
export const createRecordingEmailSender = () => {
  const sent: { to: string; code: string }[] = [];

  return {
    sent,
    sender: {
      sendOtp: async (message: { to: string; code: string }) => {
        sent.push({ to: message.to, code: message.code });
      },
    },
  };
};
