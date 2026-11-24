"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { PROFILE_SECTIONS } from "@aivo/settings-content";

import { logout } from "@/src/features/auth/api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

/**
 * The Profile destination.
 *
 * The Profile answers the question "how is AIVO configured for me?". Every
 * section of the profile lives on its own screen, and the catalog of the
 * sections is shared with the Mobile app, so a feature never exists on one
 * platform and not on the other.
 *
 * The sign-out lives here, as on Mobile. The API clears the session cookie,
 * so the client only asks for it and opens the sign-in.
 */
export default function ProfilePage() {
  const { t } = useLocale();
  const router = useRouter();
  const failureMessage = useFailureMessage();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const signOut = async () => {
    // One request at a time: a second click while the first runs is ignored.
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);
    setSignOutError(null);

    try {
      await logout();
      router.replace("/login");
    } catch (caught) {
      setSignOutError(failureMessage(caught, "auth.signOutFailed"));
      setIsSigningOut(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("navigation.profile")}
        </h1>
        <p className="text-[1.0625rem] text-muted">
          {t("navigation.question.profile")}
        </p>
      </header>

      <nav aria-label={t("navigation.profile")}>
        <ul className="flex flex-col gap-3">
          {/*
            The information of the user lives on a page of its own, which the
            button of the top right of every page opens. This row is the other
            way to it, so the data of the user is one press away from the
            settings of the app too.
          */}
          <li>
            <Link
              className="flex items-center justify-between rounded-[var(--radius-panel)] border border-line bg-surface px-6 py-5 transition-colors hover:bg-mist"
              data-testid="profile-user-info-link"
              href="/user-info"
            >
              <span className="text-[1.0625rem] font-semibold text-ink">
                {t("userInfo.title")}
              </span>
              <span aria-hidden="true" className="text-muted">
                &rarr;
              </span>
            </Link>
          </li>

          {PROFILE_SECTIONS.map((section) => (
            <li key={section.id}>
              <Link
                className="flex items-center justify-between rounded-[var(--radius-panel)] border border-line bg-surface px-6 py-5 transition-colors hover:bg-mist"
                data-testid={`profile-${section.id}-link`}
                href={section.href}
              >
                <span className="text-[1.0625rem] font-semibold text-ink">
                  {t(section.labelKey)}
                </span>
                <span aria-hidden="true" className="text-muted">
                  &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className="flex flex-col gap-3 border-t border-line pt-8">
        <button
          className="flex min-h-12 w-fit items-center rounded-full border border-danger/40 px-6 text-[0.9375rem] font-semibold text-danger transition-colors hover:bg-danger/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-60"
          data-testid="profile-sign-out"
          disabled={isSigningOut}
          onClick={() => void signOut()}
          type="button"
        >
          {isSigningOut ? t("auth.signingOut") : t("auth.signOut")}
        </button>

        {signOutError ? (
          <p className="text-sm text-danger" role="alert">
            {signOutError}
          </p>
        ) : null}
      </section>
    </div>
  );
}
