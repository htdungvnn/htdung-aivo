"use client";

import Link from "next/link";

import { useLandingAuth } from "./landing-auth-provider";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The primary call to action.
 *
 * An unauthenticated visitor is sent to the login screen to create an
 * account. An authenticated visitor is sent straight into the app. The label
 * always matches the destination so the button never lies about what happens
 * next.
 */
export function PrimaryCta({
  label,
  className,
  testId,
}: {
  label?: string;
  className?: string;
  testId?: string;
}) {
  const { state } = useLandingAuth();
  const { t } = useLocale();
  const authenticated = state === "authenticated";

  return (
    <Link
      className={className}
      data-testid={testId}
      href={authenticated ? "/home" : "/login"}
    >
      {label ?? (authenticated ? t("nav.openApp") : t("nav.startFree"))}
    </Link>
  );
}

/**
 * The secondary call to action.
 *
 * It always points at the login screen, even for a signed-in visitor, because
 * signing in again is never the right action.
 */
export function SignInCta({
  className,
  testId,
}: {
  className?: string;
  testId?: string;
}) {
  const { t } = useLocale();

  return (
    <Link className={className} data-testid={testId} href="/login">
      {t("nav.signIn")}
    </Link>
  );
}
