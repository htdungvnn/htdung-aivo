"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/src/features/auth/hooks/use-auth";

export default function Home() {
  const router = useRouter();
  const { state, user, logout } = useAuth();

  // Protected content must not be rendered before the session is validated.
  useEffect(() => {
    if (state === "unauthenticated") {
      router.replace("/login");
    }
  }, [state, router]);

  if (state === "unknown") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Loading...</p>
      </main>
    );
  }

  if (state === "unauthenticated") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Redirecting to sign in...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10 text-slate-950">
      <section className="mx-auto flex max-w-4xl flex-col gap-8">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-orange-600">
            AIVO
          </p>
          <h1 className="max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">
            Your AI Health Coach.
          </h1>
          <p className="text-lg leading-8 text-slate-700">
            Signed in as {user?.email ?? user?.displayName ?? "your account"}.
          </p>
        </div>

        <button
          className="w-fit rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
          onClick={() => void logout()}
          type="button"
        >
          Log out
        </button>
      </section>
    </main>
  );
}
