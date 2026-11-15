"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authErrorMessage } from "@aivo/i18n";

import { useAuth } from "@/src/features/auth/hooks/use-auth";
import {
  clearReturnPath,
  readReturnPath,
} from "@/src/features/auth/hooks/use-return-path";
import { useLocale } from "@/src/features/settings/locale-provider";

const RESEND_COOLDOWN_SECONDS = 60;
const OTP_LENGTH = 6;

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const { requestCode, verifyCode, state, error } = useAuth();
  const { locale, t } = useLocale();

  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const loading = pending || state === "authenticating";

  const countdown = useMemo(() => {
    const minutes = Math.floor(cooldown / 60);
    const seconds = cooldown % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }, [cooldown]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.length !== OTP_LENGTH) {
      return;
    }
    setPending(true);
    try {
      await verifyCode(email, code);

      // The destination the visitor was trying to reach survives the sign-in,
      // so the verification returns there instead of to the home screen. The
      // `replace` keeps the verification screen out of the history, so the
      // back button never returns to a spent code.
      const destination = readReturnPath();

      clearReturnPath();
      router.replace(destination ?? "/home");
    } catch {
      // The API error is surfaced through the `error` state.
    } finally {
      setPending(false);
    }
  }

  async function handleResend() {
    setPending(true);
    try {
      await requestCode(email);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch {
      // The API error is surfaced through the `error` state.
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6 py-10">
      <section className="w-full max-w-md rounded-[var(--radius-control)] border border-line bg-surface p-8 shadow-[var(--shadow-lift)]">
        <h1 className="text-center text-xl font-semibold text-ink">
          {t("auth.checkYourEmail")}
        </h1>
        <p className="mt-2 text-center text-sm text-muted">
          {t("auth.checkYourInbox")}
        </p>
        <p className="mt-1 text-center text-sm font-medium text-ink">{email}</p>

        <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit}>
          <label className="text-sm font-medium text-muted" htmlFor="code">
            {t("auth.verificationCodeLabel")}
          </label>
          <input
            autoComplete="one-time-code"
            className="rounded-[var(--radius-control)] border border-line bg-canvas px-3 py-3 text-center text-2xl tracking-[0.5em] text-ink outline-none focus:border-brand"
            data-testid="otp-input"
            id="code"
            inputMode="numeric"
            maxLength={OTP_LENGTH}
            name="code"
            onChange={(event) =>
              setCode(
                event.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH),
              )
            }
            placeholder="000000"
            value={code}
          />

          {error ? (
            <p className="text-sm text-danger" role="alert">
              {authErrorMessage(locale, error)}
            </p>
          ) : null}

          <button
            className="rounded-[var(--radius-control)] bg-brand-surface px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
            disabled={loading || code.length !== OTP_LENGTH}
            type="submit"
          >
            {loading ? t("auth.verifying") : t("auth.verify")}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <button
            className="text-muted underline disabled:opacity-60"
            disabled={cooldown > 0 || loading}
            onClick={handleResend}
            type="button"
          >
            {cooldown > 0
              ? t("auth.resendCodeIn", { seconds: countdown })
              : t("auth.resendCode")}
          </button>
          <a className="text-muted underline" href="/login">
            {t("auth.changeEmail")}
          </a>
        </div>
      </section>
    </main>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={null}>
      <VerifyOtpContent />
    </Suspense>
  );
}
