import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { dictionaries } from "@aivo/i18n";

/**
 * The OAuth callback screen.
 *
 * A failed exchange used to show a message on a black screen with no action,
 * so the user was stuck: the code cannot be redeemed twice. The mobile tests
 * have no React Native renderer, so the wiring is checked on the source.
 */
const source = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "..", "app", "auth", "callback.tsx"),
  "utf8",
);

describe("the OAuth callback screen", () => {
  it("offers a way back to the sign-in screen when the exchange fails", () => {
    expect(source).toContain('label={t("auth.backToSignIn")}');
    expect(source).toContain('router.replace("/login")');
    expect(source).toContain('testID="auth-callback-back"');
  });

  it("sends a user who is still signed in back into the app", () => {
    expect(source).toContain('state === "authenticated"');
    expect(source).toContain('label={t("auth.backToApp")}');
    expect(source).toContain('router.replace("/home")');
    expect(source).toContain('t("auth.stillSignedIn")');
  });

  it("announces the failure to a screen reader", () => {
    expect(source).toContain('accessibilityRole="alert"');
  });

  it("paints the background of the theme", () => {
    expect(source).toContain("backgroundColor: colors.canvas");
  });

  it("has the words of the action in both languages", () => {
    expect(dictionaries.vi["auth.backToSignIn"]).toBe("Quay lại đăng nhập");
    expect(dictionaries.en["auth.backToSignIn"]).toBe("Back to sign in");
  });
});
