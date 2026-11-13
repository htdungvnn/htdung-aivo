"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { emailSchema } from "@aivo/validation";

import { buildOAuthStartUrl } from "@/src/features/auth/api";
import { useAuth } from "@/src/features/auth/hooks/use-auth";

/**
 * The login screen.
 *
 * Only Google, Facebook and Email OTP are offered. There is no password
 * input, no "forgot password" and no Apple login.
 */
export default function LoginPage() {
  const router = useRouter();
  const { requestCode, state, error, errorMessage } = useAuth();
  const [email, setEmail] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const loading = pending || state === "authenticating";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setValidationError("Please enter a valid email address.");
      return;
    }

    setPending(true);
    try {
      await requestCode(parsed.data);
      router.push(`/verify?email=${encodeURIComponent(parsed.data)}`);
    } catch {
      // The API error is surfaced through the `error` state.
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-10">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-slate-950">AIVO</h1>
          <p className="mt-1 text-sm text-slate-600">Your AI Health Coach</p>
        </div>

        <div className="flex flex-col gap-3">
          <a
            className="rounded-md border border-slate-300 bg-white px-4 py-3 text-center text-sm font-medium text-slate-900 hover:bg-slate-50 disabled:opacity-60"
            data-testid="google-login"
            href={buildOAuthStartUrl("google")}
          >
            Continue with Google
          </a>

          <a
            className="rounded-md border border-slate-300 bg-white px-4 py-3 text-center text-sm font-medium text-slate-900 hover:bg-slate-50 disabled:opacity-60"
            data-testid="facebook-login"
            href={buildOAuthStartUrl("facebook")}
          >
            Continue with Facebook
          </a>

          <div className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-xs uppercase tracking-wide text-slate-400">
              OR
            </span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <form
            className="flex flex-col gap-3"
            noValidate
            onSubmit={handleSubmit}
          >
            <label
              className="text-sm font-medium text-slate-700"
              htmlFor="email"
            >
              Email
            </label>
            <input
              autoComplete="email"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
              id="email"
              inputMode="email"
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              type="email"
              value={email}
            />

            {validationError ? (
              <p className="text-sm text-red-600" role="alert">
                {validationError}
              </p>
            ) : null}

            {error && errorMessage ? (
              <p className="text-sm text-red-600" role="alert">
                {errorMessage}
              </p>
            ) : null}

            <button
              className="rounded-md bg-slate-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
              disabled={loading}
              type="submit"
            >
              {loading ? "Sending..." : "Continue with Email"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            By continuing, you agree to the Terms of Service and Privacy Policy.
          </p>
        </div>
      </section>
    </main>
  );
}
