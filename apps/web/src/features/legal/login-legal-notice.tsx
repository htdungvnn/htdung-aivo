"use client";

import Link from "next/link";

import { useLocale } from "@/src/features/settings/locale-provider";

import { legalPath } from "./documents";

const linkClass =
  "inline-flex min-h-11 items-center font-medium text-brand underline-offset-2 hover:underline";

/**
 * The sentence under the sign-in form: continuing means accepting the terms
 * and the privacy policy, and both are one tap away.
 */
export function LoginLegalNotice() {
  const { t } = useLocale();

  return (
    <p
      className="mt-4 flex flex-wrap items-center justify-center gap-x-1 text-center text-xs text-muted"
      data-testid="login-legal"
    >
      <span>{t("legal.loginPrefix")}</span>
      <Link className={linkClass} href={legalPath("terms")}>
        {t("legal.link.terms")}
      </Link>
      <span>{t("legal.loginAnd")}</span>
      <Link className={linkClass} href={legalPath("privacy")}>
        {t("legal.link.privacy")}
      </Link>
      <span>{t("legal.loginSuffix").trim()}</span>
    </p>
  );
}
