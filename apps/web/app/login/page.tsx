"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { emailSchema } from "@aivo/validation";
import { authErrorMessage } from "@aivo/i18n";
import { AIVO_BRAND_NAME } from "@aivo/theme";

import { buildOAuthStartUrl } from "@/src/features/auth/api";
import { useAuth } from "@/src/features/auth/hooks/use-auth";
import { useClientOrigin } from "@/src/features/auth/hooks/use-client-origin";
import {
  RETURN_PATH_QUERY,
  useReturnPath,
} from "@/src/features/auth/hooks/use-return-path";
import {
  FacebookMark,
  GoogleMark,
} from "@/src/features/auth/components/provider-icons";
import { Logo } from "@/src/features/landing/components/logo";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The login screen.
 *
 * Only Google, Facebook and Email OTP are offered. There is no password
 * input, no "forgot password" and no Apple login.
 */
export default function LoginPage() {
  const router = useRouter();
  const { requestCode, state, error } = useAuth();
  const { locale, t } = useLocale();
  const origin = useClientOrigin();
  const { returnPath } = useReturnPath();
  const [email, setEmail] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const loading = pending || state === "authenticating";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setValidationError(t("auth.invalidEmail"));
      return;
    }

    setPending(true);
    try {
      await requestCode(parsed.data);

      // The destination the visitor was trying to reach travels with the
      // verification, so the sign-in returns there instead of to Home.
      const query = new URLSearchParams({ email: parsed.data });

      if (returnPath) {
        query.set(RETURN_PATH_QUERY, returnPath);
      }

      router.push(`/verify?${query.toString()}`);
    } catch {
      // The API error is surfaced through the `error` state.
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6 py-10">
      <section className="w-full max-w-md rounded-[var(--radius-control)] border border-line bg-surface p-8 shadow-[var(--shadow-lift)]">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo />
          <h1 className="text-2xl font-semibold text-ink">{AIVO_BRAND_NAME}</h1>
          <p className="mt-1 text-sm text-muted">{t("auth.yourAiHealthCoach")}</p>
        </div>

        <div className="flex flex-col gap-3">
          <a
            className="flex min-h-11 items-center justify-center gap-3 rounded-[var(--radius-control)] border border-line bg-surface px-4 py-3 text-center text-sm font-medium text-ink transition-colors hover:bg-mist disabled:opacity-60"
            data-testid="google-login"
            href={buildOAuthStartUrl("google", origin)}
          >
            <GoogleMark />
            {t("auth.continueWithGoogle")}
          </a>

          <a
            className="flex min-h-11 items-center justify-center gap-3 rounded-[var(--radius-control)] border border-line bg-surface px-4 py-3 text-center text-sm font-medium text-ink transition-colors hover:bg-mist disabled:opacity-60"
            data-testid="facebook-login"
            href={buildOAuthStartUrl("facebook", origin)}
          >
            <FacebookMark />
            {t("auth.continueWithFacebook")}
          </a>

          <div className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-line" />
            <span className="text-xs uppercase tracking-wide text-muted">
              {t("auth.or")}
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <form
            className="flex flex-col gap-3"
            noValidate
            onSubmit={handleSubmit}
          >
            <label className="text-sm font-medium text-muted" htmlFor="email">
              {t("auth.emailLabel")}
            </label>
            <input
              autoComplete="email"
              className="rounded-[var(--radius-control)] border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand"
              id="email"
              inputMode="email"
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("auth.emailPlaceholder")}
              type="email"
              value={email}
            />

            {validationError ? (
              <p className="text-sm text-danger" role="alert">
                {validationError}
              </p>
            ) : null}

            {error ? (
              <p className="text-sm text-danger" role="alert">
                {authErrorMessage(locale, error)}
              </p>
            ) : null}

            <button
              className="rounded-[var(--radius-control)] bg-brand-surface px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
              disabled={loading}
              type="submit"
            >
              {loading ? t("auth.sending") : t("auth.continueWithEmail")}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            {t("auth.legal")}
          </p>
        </div>
      </section>
    </main>
  );
}
