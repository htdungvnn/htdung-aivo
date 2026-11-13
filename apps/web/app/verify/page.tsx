"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuth } from "@/src/features/auth/hooks/use-auth";

const RESEND_COOLDOWN_SECONDS = 60;
const OTP_LENGTH = 6;

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const { requestCode, verifyCode, state, error, errorMessage } = useAuth();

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
      // The onboarding screen is a separate feature and is not implemented yet,
      // so a first-time user lands on the home screen as well. The API still
      // reports `isNewUser` for the onboarding flow to pick up.
      router.push("/app");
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
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-10">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-center text-xl font-semibold text-slate-950">
          Check your email
        </h1>
        <p className="mt-2 text-center text-sm text-slate-600">
          We sent a verification code to:
        </p>
        <p className="mt-1 text-center text-sm font-medium text-slate-900">
          {email}
        </p>

        <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit}>
          <label className="text-sm font-medium text-slate-700" htmlFor="code">
            Verification code
          </label>
          <input
            autoComplete="one-time-code"
            className="rounded-md border border-slate-300 px-3 py-3 text-center text-2xl tracking-[0.5em] outline-none focus:border-slate-900"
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

          {error && errorMessage ? (
            <p className="text-sm text-red-600" role="alert">
              {errorMessage}
            </p>
          ) : null}

          <button
            className="rounded-md bg-slate-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
            disabled={loading || code.length !== OTP_LENGTH}
            type="submit"
          >
            {loading ? "Verifying..." : "Verify"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <button
            className="text-slate-600 underline disabled:opacity-60"
            disabled={cooldown > 0 || loading}
            onClick={handleResend}
            type="button"
          >
            {cooldown > 0 ? `Resend code in ${countdown}` : "Resend code"}
          </button>
          <a className="text-slate-600 underline" href="/login">
            Change email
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
