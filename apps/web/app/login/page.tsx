"use client";

/**
 * The web login screen.
 *
 * The screen follows the Stitch design: a fixed header with the mark, a
 * single card that holds the form, and a trust note below it.
 */

import { AuthApiError, createAuthClient } from "@aivo/auth-client";
import { vi } from "@aivo/i18n";
import { AivoMark } from "@aivo/theme";
import { useCallback, useEffect, useRef, useState } from "react";

import { FacebookMark, GoogleMark } from "@/components/provider-marks";
import { apiBaseUrl } from "@/lib/api";
import { clearSession, readToken, writeSession } from "@/lib/session";
import { mountGoogleButton, requestFacebookCredential } from "@/lib/social-auth";

type Status = "idle" | "sending" | "sent" | "verifying" | "signing-in" | "done";

const client = createAuthClient({
  baseUrl: apiBaseUrl(),
  getToken: readToken,
});

const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const facebookAppId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID ?? "";

/**
 * Turns an error from the API into a sentence the user can act on.
 */
const describeError = (error: unknown): string => {
  if (error instanceof AuthApiError) {
    switch (error.code) {
      case "RATE_LIMITED":
        return vi.errors.rateLimited;
      case "OTP_INVALID":
        return vi.errors.otpInvalid;
      case "PROVIDER_UNAVAILABLE":
        return vi.errors.providerUnavailable;
      case "INVALID_CREDENTIAL":
        return vi.errors.invalidCredential;
      default:
        return error.message;
    }
  }

  if (error instanceof TypeError) {
    return vi.errors.networkError;
  }

  return vi.errors.unexpected;
};

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [googleAvailable, setGoogleAvailable] = useState(false);

  const googleHostRef = useRef<HTMLDivElement | null>(null);
  const googleReadyRef = useRef(false);

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setStatus("signing-in");
    setError(null);
    setNotice(null);

    try {
      const session = await client.signInWithGoogle(credential);

      writeSession({ accessToken: session.accessToken, user: session.user });
      setStatus("done");
    } catch (caught) {
      setError(describeError(caught));
      setStatus("idle");
    }
  }, []);

  // A session from a previous visit signs the user straight in.
  useEffect(() => {
    const token = readToken();

    if (!token) {
      return;
    }

    client
      .getMe()
      .then(() => setStatus("done"))
      .catch(() => clearSession());
  }, []);

  /**
   * Google only opens its account chooser from the button it renders, so
   * the button is mounted out of view and the custom one clicks it.
   */
  useEffect(() => {
    if (!googleClientId || googleReadyRef.current) {
      return;
    }

    const host = googleHostRef.current;

    if (!host) {
      return;
    }

    let cancelled = false;

    void mountGoogleButton(googleClientId, host, (credential) => {
      void handleGoogleCredential(credential);
    }).then((mounted) => {
      if (cancelled) {
        return;
      }

      googleReadyRef.current = mounted;

      if (mounted) {
        setGoogleAvailable(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [handleGoogleCredential]);

  const handleGoogleClick = useCallback(() => {
    const host = googleHostRef.current;
    const button = host?.querySelector("iframe")?.parentElement;

    if (button instanceof HTMLElement) {
      button.click();

      return;
    }

    setError(vi.errors.providerUnavailable);
  }, []);

  const handleFacebookClick = useCallback(async () => {
    if (!facebookAppId) {
      setError(vi.errors.providerUnavailable);

      return;
    }

    setStatus("signing-in");
    setError(null);
    setNotice(null);

    try {
      const credential = await requestFacebookCredential(facebookAppId);

      if (!credential) {
        setError(vi.errors.providerUnavailable);
        setStatus("idle");

        return;
      }

      const session = await client.signInWithFacebook(credential);

      writeSession({ accessToken: session.accessToken, user: session.user });
      setStatus("done");
    } catch (caught) {
      setError(describeError(caught));
      setStatus("idle");
    }
  }, []);

  const handleSendOtp = useCallback(async () => {
    const trimmed = email.trim();

    if (!trimmed) {
      setError(vi.errors.emailRequired);

      return;
    }

    setStatus("sending");
    setError(null);
    setNotice(null);

    try {
      await client.requestOtp(trimmed);
      setNotice(vi.errors.otpSent);
      setStatus("sent");
    } catch (caught) {
      setError(describeError(caught));
      setStatus("idle");
    }
  }, [email]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();

      const trimmed = email.trim();

      if (!trimmed) {
        setError(vi.errors.emailRequired);

        return;
      }

      if (code.trim().length !== 6) {
        setError(vi.errors.otpRequired);

        return;
      }

      setStatus("verifying");
      setError(null);

      try {
        const session = await client.verifyOtp(trimmed, code.trim());

        writeSession({ accessToken: session.accessToken, user: session.user });
        setStatus("done");
      } catch (caught) {
        setError(describeError(caught));
        setStatus("sent");
      }
    },
    [code, email],
  );

  if (status === "done") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <AivoMark size={56} />
          <h1 className="text-2xl font-semibold tracking-tight">Đã đăng nhập</h1>
          <p className="text-sm text-on-surface-variant">
            Phiên của bạn đã sẵn sàng.
          </p>
        </div>
      </main>
    );
  }

  const busy = status === "sending" || status === "verifying" || status === "signing-in";

  return (
    <div className="flex min-h-screen flex-col bg-background text-on-surface antialiased selection:bg-surface-container-highest selection:text-primary">
      <header className="fixed inset-x-0 top-0 z-50 bg-background/80 backdrop-blur-xl">
        <div className="flex h-16 w-full items-center justify-between px-6">
          <a className="group flex items-center gap-2" href="#">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container transition-colors group-hover:bg-surface-container-high">
              <AivoMark size={32} />
            </div>
            <span className="text-xl font-bold tracking-tight text-primary">AIVO</span>
          </a>
        </div>
      </header>

      <main className="flex w-full flex-1 flex-col items-center justify-center px-6 pt-16">
        <div className="flex w-full max-w-[440px] flex-col gap-4 py-6">
          <div className="flex w-full flex-col gap-4 rounded-xl bg-surface-container-low p-6 shadow-2xl">
            <div className="flex flex-col items-center gap-1 text-center">
              <h1 className="text-xl font-semibold tracking-tight text-on-surface">
                {vi.login.webTitle}
              </h1>
              <p className="max-w-[340px] text-sm text-on-surface-variant">
                {vi.login.webSubtitle}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-outline bg-surface px-3 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                disabled={busy || !googleAvailable}
                onClick={handleGoogleClick}
                type="button"
              >
                <GoogleMark />
                <span>{vi.login.continueWithGoogle}</span>
              </button>

              <button
                className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-outline bg-surface px-3 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                disabled={busy || !facebookAppId}
                onClick={() => void handleFacebookClick()}
                type="button"
              >
                <FacebookMark />
                <span>{vi.login.continueWithFacebook}</span>
              </button>

              {/* Google renders its own button. It stays in the layout but
                  is pushed out of view, so the design stays intact. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden"
                ref={googleHostRef}
              />
            </div>

            <div className="relative my-1 flex items-center justify-center">
              <div className="w-full border-t border-outline" />
              <span className="absolute bg-surface-container-low px-2 text-xs text-on-surface-variant">
                {vi.login.orWithEmailOtp}
              </span>
            </div>

            <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-1">
                <label
                  className="flex items-center justify-between text-xs font-medium text-on-surface"
                  htmlFor="email-otp-input"
                >
                  <span>{vi.login.emailLabel}</span>
                </label>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined pointer-events-none absolute left-3 text-on-surface-variant"
                  >
                    mail
                  </span>
                  <input
                    autoComplete="email"
                    className="h-11 w-full rounded-lg bg-surface-dim pl-11 pr-3 text-sm text-on-surface transition-all outline-none placeholder:text-on-primary-container focus:bg-surface-container-low focus:ring-1 focus:ring-primary"
                    id="email-otp-input"
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={vi.login.emailPlaceholder}
                    type="email"
                    value={email}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label
                    className="text-xs font-medium text-on-surface"
                    htmlFor="otp-code-input"
                  >
                    {vi.login.otpLabel}
                  </label>
                  <button
                    className="text-xs font-medium text-[#10b981] hover:underline focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={busy}
                    onClick={() => void handleSendOtp()}
                    type="button"
                  >
                    {status === "sending" ? "Đang gửi..." : vi.login.sendOtp}
                  </button>
                </div>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined pointer-events-none absolute left-3 text-on-surface-variant"
                  >
                    mark_email_read
                  </span>
                  <input
                    autoComplete="one-time-code"
                    className="h-11 w-full rounded-lg bg-surface-dim pl-11 pr-3 text-sm tracking-widest text-on-surface transition-all outline-none placeholder:text-on-primary-container focus:bg-surface-container-low focus:ring-1 focus:ring-primary"
                    id="otp-code-input"
                    inputMode="numeric"
                    maxLength={6}
                    onChange={(event) =>
                      setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder={vi.login.otpPlaceholder}
                    type="text"
                    value={code}
                  />
                </div>
              </div>

              {error ? (
                <p
                  className="rounded-lg bg-error-container px-3 py-2 text-xs text-on-error-container"
                  role="alert"
                >
                  {error}
                </p>
              ) : null}

              {notice ? (
                <p
                  className="rounded-lg bg-surface px-3 py-2 text-xs text-success"
                  role="status"
                >
                  {notice}
                </p>
              ) : null}

              <button
                className="mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-surface-container-lowest shadow-md transition-opacity hover:opacity-90 active:opacity-80 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
                disabled={busy}
                type="submit"
              >
                <span>
                  {status === "verifying" ? "Đang xác thực..." : vi.login.submit}
                </span>
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
                  arrow_forward
                </span>
              </button>
            </form>
          </div>

          <div className="flex flex-col items-center gap-2 px-3 text-center">
            <div className="flex items-center justify-center gap-1 text-on-primary-container">
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
                encrypted
              </span>
              <span className="text-xs font-medium tracking-tight">
                {vi.login.securityNote}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs text-on-primary-container">
              <a className="transition-colors hover:text-on-surface" href="#">
                {vi.login.legalTerms}
              </a>
              <span>&bull;</span>
              <a className="transition-colors hover:text-on-surface" href="#">
                {vi.login.legalPrivacy}
              </a>
              <span>&bull;</span>
              <a className="transition-colors hover:text-on-surface" href="#">
                {vi.login.legalSupport}
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
