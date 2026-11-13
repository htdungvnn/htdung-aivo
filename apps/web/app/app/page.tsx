"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/src/features/auth/hooks/use-auth";
import { getOnboardingState } from "@/src/features/onboarding/api";

/**
 * The signed-in home screen.
 *
 * The landing page owns `/`; the protected experience lives here.
 */
export default function AppHome() {
  const router = useRouter();
  const { state, user, logout } = useAuth();

  // Protected content must not be rendered before the session is validated.
  useEffect(() => {
    if (state === "unauthenticated") {
      router.replace("/login");
    }
  }, [state, router]);

  // The server owns the onboarding state, so the home screen asks it before
  // it shows anything.
  useEffect(() => {
    if (state !== "authenticated") {
      return;
    }

    let active = true;
    void getOnboardingState()
      .then((onboarding) => {
        if (!active) {
          return;
        }
        if (onboarding.status !== "COMPLETED") {
          router.replace("/onboarding");
        }
      })
      .catch(() => {
        // A failed lookup must not trap the user on a blank screen; the home
        // screen stays available and the onboarding is offered again.
      });

    return () => {
      active = false;
    };
  }, [router, state]);

  if (state === "unknown") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">Loading...</p>
      </main>
    );
  }

  if (state === "unauthenticated") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">Redirecting to sign in...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <section className="mx-auto flex max-w-4xl flex-col gap-8">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold tracking-wide text-forest">
            AIVO
          </p>
          <h1 className="max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">
            Your AI Health Coach.
          </h1>
          <p className="text-lg leading-8 text-muted">
            Signed in as {user?.email ?? user?.displayName ?? "your account"}.
          </p>
        </div>

        <Link
          className="w-fit rounded-full bg-forest px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-forest-deep"
          href="/nutrition"
        >
          Open Nutrition
        </Link>

        <button
          className="w-fit rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-mist"
          onClick={() => void logout()}
          type="button"
        >
          Log out
        </button>
      </section>
    </main>
  );
}
