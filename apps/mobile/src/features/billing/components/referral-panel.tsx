import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";

import { apiErrorMessage } from "@aivo/i18n";
import { inviteLink } from "@aivo/navigation";
import { paletteFor } from "@aivo/theme";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useReferral } from "../hooks/use-referral";

type Feedback = { tone: "success" | "error"; text: string } | null;

/**
 * The referral program of the user.
 *
 * The panel shows the invite code of the user, shares it through the share
 * sheet of the system, and offers to redeem the code of a friend while the
 * server still allows it. Nothing here is a purchase.
 */
export function ReferralPanel() {
  const { t, locale } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const { summary, isLoading, hasError, isRedeeming, reload, redeem } =
    useReferral();

  const [code, setCode] = useState("");
  const [shareFailed, setShareFailed] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  if (isLoading && !summary) {
    return null;
  }

  if (hasError || !summary) {
    return (
      <View
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}
        testID="referral-error"
      >
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("referral.loadFailed")}
        </AivoText>
        <Button
          label={t("common.tryAgain")}
          onPress={reload}
          size="sm"
          variant="secondary"
        />
      </View>
    );
  }

  const share = async () => {
    setShareFailed(false);
    try {
      await Share.share({
        message: t("referral.shareMessage", {
          days: summary.inviteeDays,
          url: inviteLink(summary.code),
        }),
      });
    } catch {
      setShareFailed(true);
    }
  };

  const submit = async () => {
    setFeedback(null);
    const outcome = await redeem(code);

    if (outcome.kind === "redeemed") {
      setFeedback({
        tone: "success",
        text: t("referral.redeemed", { days: summary.inviteeDays }),
      });
      return;
    }

    setFeedback({
      tone: "error",
      text:
        outcome.kind === "invalidFormat"
          ? t("referral.invalidFormat")
          : apiErrorMessage(locale, outcome.code),
    });
  };

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}
      testID="referral-panel"
    >
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("referral.title")}
      </AivoText>
      <AivoText style={[styles.body, { color: colors.ink }]}>
        {t("referral.lead", {
          inviteeDays: summary.inviteeDays,
          inviterDays: summary.inviterDays,
          maxRewards: summary.maxRewards,
        })}
      </AivoText>

      <View>
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("referral.codeLabel")}
        </AivoText>
        <AivoText
          selectable
          style={[styles.code, { color: colors.ink }]}
          testID="referral-code"
        >
          {summary.code}
        </AivoText>
      </View>

      <Button
        label={t("referral.share")}
        onPress={() => void share()}
        size="sm"
        testID="referral-share"
      />
      {shareFailed ? (
        <AivoText
          accessibilityLiveRegion="polite"
          style={[styles.muted, { color: colors.danger }]}
        >
          {t("referral.shareFailed")}
        </AivoText>
      ) : null}

      {summary.invited > 0 ? (
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("referral.stats", {
            invited: summary.invited,
            days: summary.rewardedDays,
          })}
        </AivoText>
      ) : null}

      {summary.redeemed ? (
        <AivoText
          style={[styles.muted, { color: colors.muted }]}
          testID="referral-redeemed"
        >
          {feedback?.tone === "success"
            ? feedback.text
            : t("referral.redeemedBefore")}
        </AivoText>
      ) : null}

      {!summary.redeemed && summary.canRedeem ? (
        <View style={[styles.redeem, { borderColor: colors.line }]}>
          <AivoText style={[styles.label, { color: colors.ink }]}>
            {t("referral.redeemTitle")}
          </AivoText>
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("referral.redeemLead", { days: summary.inviteeDays })}
          </AivoText>
          <AivoInput
            accessibilityLabel={t("referral.redeemLabel")}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={8}
            onChangeText={setCode}
            placeholder={t("referral.redeemPlaceholder")}
            style={[
              styles.input,
              { borderColor: colors.line, color: colors.ink, backgroundColor: colors.canvas },
            ]}
            testID="referral-input"
            value={code}
          />
          <Button
            disabled={code.trim().length === 0}
            label={isRedeeming ? t("referral.redeeming") : t("referral.redeem")}
            loading={isRedeeming}
            onPress={() => void submit()}
            size="sm"
            testID="referral-redeem-submit"
            variant="secondary"
          />
          {feedback ? (
            <AivoText
              accessibilityLiveRegion="polite"
              style={[
                styles.muted,
                { color: feedback.tone === "error" ? colors.danger : colors.muted },
              ]}
            >
              {feedback.text}
            </AivoText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: FeatureSpacing.sm,
    padding: FeatureSpacing.lg,
    borderWidth: 1,
    borderRadius: FeatureRadius.lg,
  },
  eyebrow: {
    ...Typography.caption,
    fontWeight: "700",
  },
  body: {
    ...Typography.body,
  },
  label: {
    ...Typography.label,
  },
  muted: {
    ...Typography.small,
  },
  code: {
    ...Typography.metric,
    fontSize: 26,
    lineHeight: 36,
    letterSpacing: 4,
  },
  redeem: {
    gap: FeatureSpacing.sm,
    marginTop: FeatureSpacing.sm,
    paddingTop: FeatureSpacing.md,
    borderTopWidth: 1,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: FeatureSpacing.md,
    borderWidth: 1,
    borderRadius: FeatureRadius.md,
    letterSpacing: 3,
  },
});
