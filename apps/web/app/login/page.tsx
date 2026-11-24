"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AtSign, Lock, Mail } from "lucide-react";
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
import { BrandMark } from "@/src/features/landing/components/logo";
import { LoginLegalNotice } from "@/src/features/legal/login-legal-notice";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The login screen.
 *
 * Only Google, Facebook and Email OTP are offered. There is no password
 * input, no "forgot password" and no Apple login.
 *
 * The screen sits on the forest field of the brand, with the telemetry rings
 * of the field behind the card. The rings are decorative: they carry no
 * information and they never move.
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
    <div className="aivo-field relative flex min-h-screen flex-col justify-between overflow-hidden bg-canvas">
      <TelemetryBackdrop />

      <header className="relative z-10 flex w-full justify-center py-6">
        <div className="flex items-center gap-2.5">
          <BrandMark size={36} />
          <span className="text-xl font-extrabold tracking-tight text-ink">
            {AIVO_BRAND_NAME}
          </span>
        </div>
      </header>

      <main className="relative z-10 flex w-full flex-1 items-center justify-center px-4 py-8">
        <section className="w-full max-w-[30rem] rounded-[var(--radius-panel)] border border-line bg-surface/80 p-6 shadow-[var(--shadow-panel)] backdrop-blur-2xl sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-surface-alt px-3 py-1 text-[0.6875rem] font-semibold text-brand">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-brand"
              />
              {t("web.login.eyebrow")}
            </span>

            <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-medium text-muted">
              <Lock aria-hidden="true" className="h-3.5 w-3.5 text-brand" />
              {t("web.login.secure")}
            </span>
          </div>

      <div className="mb-7 flex flex-col items-center gap-3 text-center">
        <BrandMark size={56} />
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          {AIVO_BRAND_NAME}
        </h1>
        <p className="text-sm font-medium text-muted">
          {t("auth.yourAiHealthCoach")}
        </p>
      </div>

          <div className="flex flex-col gap-3">
            <a
              className="flex min-h-12 items-center justify-center gap-3 rounded-[var(--radius-control)] bg-surface-alt px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-mist disabled:opacity-60"
              data-testid="google-login"
              href={buildOAuthStartUrl("google", origin)}
            >
              <GoogleMark />
              {t("auth.continueWithGoogle")}
            </a>

            <a
              className="flex min-h-12 items-center justify-center gap-3 rounded-[var(--radius-control)] bg-surface-alt px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-mist disabled:opacity-60"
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
              <label
                className="text-xs font-semibold text-ink"
                htmlFor="email"
              >
                {t("auth.emailLabel")}
              </label>

              <p className="-mt-1 text-xs text-muted">
                {t("web.login.emailHint")}
              </p>

              <div className="relative flex items-center">
                <AtSign
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 h-5 w-5 text-muted"
                />
                <input
                  autoComplete="email"
                  className="w-full rounded-[var(--radius-control)] border border-line bg-surface-alt py-3 pr-4 pl-11 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-brand"
                  id="email"
                  inputMode="email"
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t("auth.emailPlaceholder")}
                  type="email"
                  value={email}
                />
              </div>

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
                className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-surface px-4 py-3.5 text-sm font-bold text-on-brand-surface transition-colors hover:bg-brand-hover disabled:opacity-60"
                disabled={loading}
                type="submit"
              >
                {loading ? t("auth.sending") : t("auth.continueWithEmail")}
                <Mail aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </form>

            <p className="flex items-start gap-3 rounded-[var(--radius-control)] bg-surface-alt px-3 py-2.5 text-xs leading-snug text-muted">
              <Lock
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-brand"
              />
              {t("web.login.privacy")}
            </p>

            <LoginLegalNotice />
          </div>
        </section>
      </main>

      <footer className="relative z-10 w-full py-5 text-center text-[0.6875rem] text-muted">
        {t("web.login.footer", { year: new Date().getFullYear() })}
      </footer>
    </div>
  );
}

/**
 * The telemetry rings behind the sign-in card.
 *
 * The rings are a decoration of the forest field: they carry no information,
 * so they are hidden from assistive technology.
 */
function TelemetryBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-30 select-none"
    >
      <div className="absolute -top-24 h-[38rem] w-[38rem] rounded-full bg-brand/10 blur-[8rem]" />
      <div className="absolute -bottom-20 h-[28rem] w-[28rem] rounded-full bg-field-tertiary/10 blur-[6rem]" />

      <svg
        className="h-[50rem] w-[50rem] text-line"
        fill="none"
        viewBox="0 0 800 800"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="400" cy="400" r="380" stroke="currentColor" strokeDasharray="6 8" strokeWidth="1" />
        <circle cx="400" cy="400" opacity="0.6" r="290" stroke="currentColor" strokeDasharray="4 6" strokeWidth="1" />
        <circle cx="400" cy="400" opacity="0.3" r="200" stroke="currentColor" strokeDasharray="2 4" strokeWidth="1" />
        <circle cx="400" cy="20" fill="var(--color-brand)" opacity="0.6" r="3" />
        <circle cx="690" cy="400" fill="var(--color-brand)" opacity="0.5" r="3" />
        <circle cx="210" cy="590" fill="var(--color-brand)" opacity="0.4" r="3" />
        <path
          d="M 280 400 L 320 400 L 335 375 L 350 425 L 365 390 L 375 405 L 385 400 L 520 400"
          opacity="0.35"
          stroke="var(--color-brand)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
