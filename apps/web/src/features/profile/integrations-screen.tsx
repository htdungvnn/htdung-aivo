"use client";

import { useCallback, useEffect, useState } from "react";

import { signInProviderLabelKey } from "@aivo/settings-content";
import type { AuthIdentitySummary } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { EmptyState, ErrorState, Panel } from "@aivo/ui";

import { getAuthIdentities } from "./api";
import { ProfileScreenShell } from "./profile-shell";

/**
 * The integrations of the account.
 *
 * The screen shows the sign-in methods linked to the account. The
 * identifier of a provider never leaves the server: the screen only needs to
 * know which methods are linked and whether their email is verified.
 */
type LoadState = "loading" | "ready" | "error";

export function IntegrationsScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [identities, setIdentities] = useState<AuthIdentitySummary[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getAuthIdentities()
      .then((result) => {
        if (!active) {
          return;
        }

        setIdentities(result.identities);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setErrorMessage(
          failureMessage(caught, "settings.integrations.loadFailed"),
        );
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  return (
    <ProfileScreenShell
      description={t("settings.integrations.description")}
      title={t("settings.integrations.title")}
    >
      {loadState === "loading" ? (
        <p className="text-sm text-muted">{t("common.loading")}</p>
      ) : null}

      {loadState === "error" ? (
        <ErrorState
          onRetry={load}
          retryLabel={t("common.tryAgain")}
          title={t("settings.integrations.loadFailed")}
        />
      ) : null}

      {loadState === "ready" ? (
        <Panel title={t("settings.integrations.signInMethods")}>
          {identities.length === 0 ? (
            <EmptyState
              description={t("settings.integrations.empty")}
              title={t("settings.integrations.title")}
            />
          ) : (
            <ul className="flex flex-col" data-testid="integrations-list">
              {identities.map((identity) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-4 first:border-t-0"
                  key={`${identity.provider}-${identity.createdAt}`}
                >
                  <div className="flex flex-col gap-1">
                    <span className="text-[1.0625rem] font-medium text-ink">
                      {t(signInProviderLabelKey(identity.provider))}
                    </span>

                    {identity.email ? (
                      <span className="text-sm text-muted">
                        {identity.email}
                      </span>
                    ) : null}
                  </div>

                  <span className="text-sm text-muted">
                    {identity.emailVerified
                      ? t("settings.integrations.verified")
                      : t("settings.integrations.notVerified")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ) : null}

      {errorMessage ? (
        <p className="text-sm text-danger" data-testid="integrations-error">
          {errorMessage}
        </p>
      ) : null}
    </ProfileScreenShell>
  );
}
