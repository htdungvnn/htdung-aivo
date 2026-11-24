import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { signInProviderLabelKey } from "@aivo/settings-content";
import type { AuthIdentitySummary } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsSectionLabel } from "@/features/settings/components/settings-section-label";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";

import { getAuthIdentities } from "../api";
import { ProfileScreenShell } from "../profile-shell";

/**
 * The integrations of the account.
 *
 * The screen shows the sign-in methods linked to the account. The
 * identifier of a provider never leaves the server: the screen only needs to
 * know which methods are linked and whether their email is verified.
 */
type LoadState = "loading" | "ready" | "error";

export function IntegrationsScreen() {
  const { getToken } = useAuth();
  const { t } = useLocale();
  const colors = useSettingsColors();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [identities, setIdentities] = useState<AuthIdentitySummary[]>([]);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();

      if (!token) {
        return;
      }

      try {
        const result = await getAuthIdentities(token);

        if (!active) {
          return;
        }

        setIdentities(result.identities);
        setLoadState("ready");
      } catch {
        if (!active) {
          return;
        }

        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce]);

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  if (loadState === "loading") {
    return (
      <ProfileScreenShell
        description={t("settings.integrations.description")}
        title={t("settings.integrations.title")}
      >
        <AivoText style={{ color: colors.muted }}>
          {t("common.loading")}
        </AivoText>
      </ProfileScreenShell>
    );
  }

  if (loadState === "error") {
    return (
      <ProfileScreenShell
        description={t("settings.integrations.description")}
        title={t("settings.integrations.title")}
      >
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          title={t("settings.integrations.loadFailed")}
        />
      </ProfileScreenShell>
    );
  }

  return (
    <ProfileScreenShell
      description={t("settings.integrations.description")}
      title={t("settings.integrations.title")}
    >
      <View style={styles.section}>
        <SettingsSectionLabel>
          {t("settings.integrations.signInMethods")}
        </SettingsSectionLabel>

        <SettingsCard>
          {identities.length === 0 ? (
            <EmptyState
              description={t("settings.integrations.empty")}
              title={t("settings.integrations.title")}
            />
          ) : (
            identities.map((identity, index) => (
              <View
                key={`${identity.provider}-${identity.createdAt}`}
                style={[
                  styles.row,
                  index === 0 ? null : styles.rowBorder,
                  index === 0 ? null : { borderBottomColor: colors.hairline },
                ]}
              >
                <View style={styles.rowText}>
                  <AivoText style={[styles.label, { color: colors.ink }]}>
                    {t(signInProviderLabelKey(identity.provider))}
                  </AivoText>

                  {identity.email ? (
                    <AivoText style={[styles.hint, { color: colors.muted }]}>
                      {identity.email}
                    </AivoText>
                  ) : null}
                </View>

                <AivoText style={[styles.hint, { color: colors.muted }]}>
                  {identity.emailVerified
                    ? t("settings.integrations.verified")
                    : t("settings.integrations.notVerified")}
                </AivoText>
              </View>
            ))
          )}
        </SettingsCard>
      </View>
    </ProfileScreenShell>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: FeatureSpacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: FeatureSpacing.md,
    paddingVertical: FeatureSpacing.md,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    gap: FeatureSpacing.xs,
  },
  label: {
    ...Typography.body,
    fontWeight: "600",
  },
  hint: {
    ...Typography.caption,
  },
});
