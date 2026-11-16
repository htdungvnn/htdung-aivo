import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import type { WeeklyReportPreferences } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { getSession } from "@/features/auth/api";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useLocale } from "@/features/settings/locale-provider";
import { useTheme } from "@/hooks/use-theme";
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
  const colors = useTheme();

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
      <Panel title={t("settings.email.currentEmail")}>
        <AivoText style={[styles.value, { color: colors.text }]} testID="email-current">
          {email ?? t("settings.email.noEmail")}
        </AivoText>
      </Panel>

      <Panel title={t("settings.email.weeklyReport")}>
        <AivoText style={[styles.hint, { color: colors.textSecondary }]}>
          {t("settings.email.weeklyReportDescription")}
        </AivoText>

        <View style={styles.switchRow}>
          <Switch
            accessibilityLabel={t("settings.email.enabled")}
            disabled={!email}
            onValueChange={() => void toggle()}
            trackColor={{ false: colors.line, true: colors.brand }}
            value={preferences?.emailEnabled ?? false}
          />

          <AivoText style={[styles.value, { color: colors.text }]}>
            {t("settings.email.enabled")}
          </AivoText>
        </View>
      </Panel>
    </ProfileScreenShell>
  );
}

const styles = StyleSheet.create({
  value: {
    ...Typography.body,
    fontWeight: "600",
  },
  hint: {
    ...Typography.caption,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.md,
    minHeight: 44,
  },
});
