import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import type { WeeklyReportPreferences } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { getSession } from "@/features/auth/api";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsSectionLabel } from "@/features/settings/components/settings-section-label";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";
import {
  getWeeklyReportPreferences,
  saveWeeklyReportPreferences,
} from "@/features/weekly-report/api";

import { ProfileScreenShell } from "../profile-shell";

/**
 * The email of the account.
 *
 * The screen shows the email the account uses and whether the weekly report
 * is delivered to it. Both answers live on the server: the email comes with
 * the session and the delivery comes with the preferences of the report.
 */
type LoadState = "loading" | "ready" | "error";

export function EmailScreen() {
  const { getToken } = useAuth();
  const { t } = useLocale();
  const colors = useSettingsColors();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [email, setEmail] = useState<string | null>(null);
  const [preferences, setPreferences] =
    useState<WeeklyReportPreferences | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();

      if (!token) {
        return;
      }

      try {
        const [session, reportPreferences] = await Promise.all([
          getSession(token),
          getWeeklyReportPreferences(token),
        ]);

        if (!active) {
          return;
        }

        setEmail(session.user.email);
        setPreferences(reportPreferences);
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

  const toggle = useCallback(async () => {
    const token = await getToken();

    if (!token || !preferences) {
      return;
    }

    try {
      const stored = await saveWeeklyReportPreferences(token, {
        ...preferences,
        emailEnabled: !preferences.emailEnabled,
      });

      setPreferences(stored);
    } catch {
      // The switch keeps its previous state; the next attempt tries again.
    }
  }, [getToken, preferences]);

  if (loadState === "loading") {
    return (
      <ProfileScreenShell
        description={t("settings.email.description")}
        title={t("settings.email.title")}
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
        description={t("settings.email.description")}
        title={t("settings.email.title")}
      >
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          title={t("settings.email.loadFailed")}
        />
      </ProfileScreenShell>
    );
  }

  return (
    <ProfileScreenShell
      description={t("settings.email.description")}
      title={t("settings.email.title")}
    >
      <View style={styles.section}>
        <SettingsSectionLabel>
          {t("settings.email.currentEmail")}
        </SettingsSectionLabel>

        <SettingsCard>
          <AivoText
            style={[styles.value, { color: colors.ink }]}
            testID="email-current"
          >
            {email ?? t("settings.email.noEmail")}
          </AivoText>
        </SettingsCard>
      </View>

      <View style={styles.section}>
        <SettingsSectionLabel>
          {t("settings.email.weeklyReport")}
        </SettingsSectionLabel>

        <SettingsCard>
          <AivoText style={[styles.hint, { color: colors.muted }]}>
            {t("settings.email.weeklyReportDescription")}
          </AivoText>

          <View style={styles.switchRow}>
            <Switch
              accessibilityLabel={t("settings.email.enabled")}
              disabled={!email}
              onValueChange={() => void toggle()}
              trackColor={{ false: colors.hairline, true: colors.brand }}
              value={preferences?.emailEnabled ?? false}
            />

            <AivoText style={[styles.value, { color: colors.ink }]}>
              {t("settings.email.enabled")}
            </AivoText>
          </View>
        </SettingsCard>
      </View>
    </ProfileScreenShell>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: FeatureSpacing.sm,
  },
  value: {
    ...Typography.body,
    fontWeight: "600",
    paddingVertical: FeatureSpacing.md,
  },
  hint: {
    ...Typography.caption,
    paddingVertical: FeatureSpacing.md,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.md,
    minHeight: 44,
    paddingBottom: FeatureSpacing.md,
  },
});
