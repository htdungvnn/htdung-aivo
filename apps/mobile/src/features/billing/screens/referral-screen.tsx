import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { openBrowserAsync } from "expo-web-browser";

import type { TranslationKey } from "@aivo/i18n";
import { apiErrorMessage, formatNumber } from "@aivo/i18n";
import { inviteLink, AIVO_WEB_URL } from "@aivo/navigation";
import { planLabel, statusKey } from "@aivo/billing-content";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { ErrorState } from "@/components/error-state";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { SettingsBackButton } from "@/features/settings/components/settings-back-button";
import { useSettingsColors } from "@/features/settings/settings-theme";

import {
  ExpiredBadge,
  HistoryQuota,
  PlanIcon,
} from "../components/history-quota";
import {
  useReferral,
  type RedeemOutcome,
} from "../hooks/use-referral";
import { useSubscription } from "../hooks/use-subscription";

/**
 * The plan of the user and the program of the invitation.
 *
 * The screen answers two questions at once: "what does my plan give me
 * today?" and "how do I earn more Pro?". The Stitch design puts them on one
 * page, because a user who is invited only wants one screen.
 *
 * Every number is a number the server sent: the plan, the status, the
 * remaining uses of the period and the rules of the referral program. The
 * screen only chooses the words.
 */
export function ReferralScreen() {
  const insets = useSafeAreaInsets();
  const { t, locale } = useLocale();
  const colors = useSettingsColors();
  const subscription = useSubscription();
  const referral = useReferral();

  const [code, setCode] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);

  const { redeem, reload: reloadReferral } = referral;
  const { toggleCancellation } = subscription;

  /**
   * The plan of the user and its state.
   *
   * The server resolves the plan: the trial while it runs, the paid plan
   * afterwards and the Free plan when nothing is active.
   */
  const plan = subscription.subscription?.effectivePlan ?? "FREE";
  const status = subscription.subscription?.effectiveStatus ?? "FREE";
  const periodEnd = subscription.subscription?.subscription?.currentPeriodEndsAt ?? null;

  const trial = subscription.trial;

  const share = useCallback(async () => {
    if (!referral.summary) {
      return;
    }

    setShareFailed(false);

    try {
      await Share.share({
        message: t("referral.shareMessage", {
          days: referral.summary.inviteeDays,
          url: inviteLink(referral.summary.code),
        }),
      });
    } catch {
      setShareFailed(true);
    }
  }, [referral.summary, t]);

  const copyCode = useCallback(async () => {
    if (!referral.summary) {
      return;
    }

    await Clipboard.setStringAsync(referral.summary.code);
    setCopied(true);
  }, [referral.summary]);

  const submit = useCallback(async () => {
    setFeedback(null);

    const outcome: RedeemOutcome = await redeem(code);

    if (outcome.kind === "redeemed") {
      setFeedback({
        tone: "success",
        text: t("referral.redeemed", { days: referral.summary?.inviteeDays ?? 0 }),
      });
      setCode("");
      return;
    }

    setFeedback({
      tone: "error",
      text:
        outcome.kind === "invalidFormat"
          ? t("referral.invalidFormat")
          : apiErrorMessage(locale, outcome.code),
    });
  }, [code, locale, referral.summary, redeem, t]);

  const upgrade = useCallback(() => {
    void openBrowserAsync(new URL("/pricing", AIVO_WEB_URL).toString());
  }, []);

  if (referral.hasError && !referral.summary) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <ErrorState
          onRetry={reloadReferral}
          retryLabel={t("common.tryAgain")}
          testID="referral-error"
          title={t("referral.loadFailed")}
        />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + FeatureSpacing.lg, paddingBottom: insets.bottom + 96 },
      ]}
      testID="referral-screen"
    >
      <View style={styles.header}>
        <SettingsBackButton testID="referral-back" />

        <AivoText style={[styles.title, { color: colors.ink }]}>
          {t("subscription.title")}
        </AivoText>

        <AivoText style={[styles.subtitle, { color: colors.muted }]}>
          {t("referral.title")}
        </AivoText>
      </View>

      {/*
        The card of the plan.

        The state of the plan comes from the server: the badge says whether
        the Pro period is over, and the note says when it ended.
      */}
      <View
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.hairline }]}
        testID="referral-plan-card"
      >
        <View style={styles.planHeader}>
          <View style={styles.planText}>
            {status === "EXPIRED" || status === "CANCELED" ? <ExpiredBadge /> : null}

            <AivoText style={[styles.planName, { color: colors.ink }]}>
              {planLabel(plan)}
            </AivoText>

            <AivoText style={[styles.muted, { color: colors.muted }]}>
              {t(statusKey(status))}
            </AivoText>

            {periodEnd ? (
              <AivoText
                style={[styles.muted, { color: colors.muted }]}
                testID="referral-plan-period"
              >
                {t("subscription.plan.expiredNote", {
                  date: new Date(periodEnd).toLocaleDateString(
                    locale === "vi" ? "vi-VN" : "en-US",
                  ),
                })}
              </AivoText>
            ) : null}
          </View>

          <PlanIcon />
        </View>

        {/*
          The uses of the period.

          The bar is the ratio the server sent, so the card and the matrix of
          the plan can never disagree.
        */}
        <HistoryQuota usages={subscription.usages} testID="referral-plan-quota" />

        <View style={styles.planActions}>
          <Button
            label={t("subscription.plan.upgrade")}
            onPress={upgrade}
            size="sm"
            style={styles.planButton}
            testID="referral-upgrade"
          />

          <Button
            label={t("subscription.plan.cancelRenewal")}
            onPress={() => void toggleCancellation()}
            size="sm"
            style={styles.planButton}
            variant="secondary"
            testID="referral-cancel"
          />
        </View>
      </View>

      {/*
        The program of the invitation.

        The rules come from the server: the days of the friend, the days of
        the inviter and the number of the rewards.
      */}
      {referral.summary ? (
        <View
          style={[styles.referralCard, { borderColor: colors.hairline }]}
          testID="referral-program-card"
        >
          <View style={styles.programHeader}>
            <View style={[styles.programBadge, { borderColor: colors.badge }]}>
              <Ionicons color={colors.brand} name="gift" size={12} />
              <AivoText style={[styles.programBadgeText, { color: colors.brand }]}>
                {t("referral.programBadge")}
              </AivoText>
            </View>

            <AivoText style={[styles.hint, { color: colors.muted }]}>
              {t("referral.maxDays", {
                days: formatNumber(locale, referral.summary.maxRewards),
              })}
            </AivoText>
          </View>

          <AivoText style={[styles.headline, { color: colors.ink }]}>
            {t("referral.headline")}
          </AivoText>

          <AivoText style={[styles.accentHeadline, { color: colors.brand }]}>
            {t("referral.headlineAccent", {
              days: formatNumber(locale, referral.summary.maxRewards),
            })}
          </AivoText>

          <AivoText style={[styles.body, { color: colors.muted }]}>
            {t("referral.rules", {
              inviteeDays: referral.summary.inviteeDays,
              inviterDays: referral.summary.inviterDays,
            })}
          </AivoText>

          {/*
            The code of the user.

            The code is the only thing a friend needs, so it sits in a card of
            its own and can be copied with one press.
          */}
          <View
            style={[styles.codeCard, { borderColor: colors.hairline, backgroundColor: colors.surfaceLow }]}
            testID="referral-code-card"
          >
            <View style={styles.codeText}>
              <AivoText style={[styles.codeLabel, { color: colors.muted }]}>
                {t("referral.codeTitle")}
              </AivoText>

              <AivoText
                selectable
                style={[styles.code, { color: colors.ink }]}
                testID="referral-code"
              >
                {referral.summary.code}
              </AivoText>
            </View>

            <Pressable
              accessibilityLabel={t("referral.copyCode")}
              accessibilityRole="button"
              onPress={() => void copyCode()}
              style={({ pressed }) => [
                styles.copyButton,
                { borderColor: colors.hairline },
                pressed ? styles.pressed : null,
              ]}
              testID="referral-copy-code"
            >
              <Ionicons
                color={colors.brand}
                name={copied ? "checkmark" : "copy-outline"}
                size={14}
              />
              <AivoText style={[styles.copyText, { color: colors.brand }]}>
                {copied ? t("referral.copy") : t("referral.copyCode")}
              </AivoText>
            </Pressable>
          </View>

          <Button
            icon={<Ionicons color={colors.onBrand} name="paper-plane" size={14} />}
            label={t("referral.shareCta")}
            onPress={() => void share()}
            size="md"
            style={styles.shareButton}
            testID="referral-share"
          />

          {shareFailed ? (
            <AivoText
              accessibilityLiveRegion="polite"
              style={[styles.hint, { color: colors.danger }]}
            >
              {t("referral.shareFailed")}
            </AivoText>
          ) : null}

          {copied ? (
            <AivoText
              accessibilityLiveRegion="polite"
              style={[styles.hint, { color: colors.brand }]}
              testID="referral-copied"
            >
              {t("referral.codeCopied")}
            </AivoText>
          ) : null}

          {/*
            The counters of the program.

            The number of the friends and the number of the slots left come
            from the server, so the user never sees a promise the program
            cannot keep.
          */}
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Ionicons color={colors.brand} name="people" size={13} />
              <AivoText style={[styles.hint, { color: colors.muted }]}>
                {t("referral.invitedCount", {
                  count: referral.summary.invited,
                })}
              </AivoText>
            </View>

            <View style={[styles.statDivider, { backgroundColor: colors.hairline }]} />

            <View style={styles.stat}>
              <Ionicons color={colors.badgeInk} name="hourglass" size={13} />
              <AivoText style={[styles.hint, { color: colors.muted }]}>
                {t("referral.remainingCount", {
                  count: Math.max(0, referral.summary.maxRewards - referral.summary.rewarded),
                })}
              </AivoText>
            </View>
          </View>
        </View>
      ) : (
        <ActivityIndicator color={colors.brand} style={styles.loading} />
      )}

      {/*
        The code of a friend.

        The form is only shown while the server says the user may still
        redeem a code: the rule belongs to the server, never to the screen.
      */}
      {referral.summary && !referral.summary.redeemed && referral.summary.canRedeem ? (
        <View
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.hairline }]}
          testID="referral-redeem-card"
        >
          <View style={styles.redeemHeader}>
            <View style={[styles.redeemIcon, { backgroundColor: colors.badge }]}>
              <Ionicons color={colors.brand} name="ticket" size={13} />
            </View>

            <AivoText style={[styles.redeemTitle, { color: colors.ink }]}>
              {t("referral.redeemTitle")}
            </AivoText>
          </View>

          <AivoText style={[styles.body, { color: colors.muted }]}>
            {t("referral.redeemHint", { days: referral.summary.inviteeDays })}
          </AivoText>

          <View style={styles.redeemRow}>
            <AivoInput
              accessibilityLabel={t("referral.redeemLabel")}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
              onChangeText={setCode}
              onSubmitEditing={() => void submit()}
              placeholder={t("referral.redeemPlaceholder")}
              returnKeyType="done"
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceLow,
                  borderColor: colors.hairline,
                  color: colors.ink,
                },
              ]}
              testID="referral-input"
              value={code}
            />

            <Button
              disabled={code.trim().length === 0}
              label={t("referral.redeem")}
              loading={referral.isRedeeming}
              onPress={() => void submit()}
              size="sm"
              style={styles.redeemButton}
              testID="referral-redeem-submit"
            />
          </View>

          {feedback ? (
            <AivoText
              accessibilityLiveRegion="polite"
              style={[
                styles.hint,
                { color: feedback.tone === "error" ? colors.danger : colors.brand },
              ]}
            >
              {feedback.text}
            </AivoText>
          ) : null}
        </View>
      ) : null}

      {referral.summary?.redeemed ? (
        <AivoText
          style={[styles.hint, { color: colors.muted }]}
          testID="referral-redeemed"
        >
          {t("referral.redeemedBefore")}
        </AivoText>
      ) : null}

      {/*
        The privileges of Pro.

        The list tells the user what an upgrade gives, so the offer of the
        upgrade is an informed decision.
      */}
      <View
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.hairline }]}
        testID="referral-benefits"
      >
        <View style={styles.benefitsHeader}>
          <AivoText style={[styles.benefitsTitle, { color: colors.brand }]}>
            {t("subscription.proBenefits.title")}
          </AivoText>

          <View style={[styles.unlockBadge, { borderColor: colors.hairline }]}>
            <AivoText style={[styles.hint, { color: colors.muted }]}>
              {t("subscription.proBenefits.unlockAll")}
            </AivoText>
          </View>
        </View>

        {PRO_BENEFITS.map((benefit) => (
          <View
            key={benefit.titleKey}
            style={[styles.benefit, { borderColor: colors.hairline }]}
          >
            <View style={[styles.benefitIcon, { backgroundColor: colors.badge }]}>
              <Ionicons color={colors.brand} name={benefit.icon} size={14} />
            </View>

            <View style={styles.benefitText}>
              <AivoText style={[styles.benefitTitle, { color: colors.ink }]}>
                {t(benefit.titleKey)}
              </AivoText>

              <AivoText style={[styles.hint, { color: colors.muted }]}>
                {t(benefit.bodyKey)}
              </AivoText>
            </View>
          </View>
        ))}
      </View>

      {trial && trial.active ? (
        <AivoText style={[styles.hint, { color: colors.muted }]}>
          {t("subscription.trial.active", { days: trial.daysRemaining ?? 0 })}
        </AivoText>
      ) : null}
    </ScrollView>
  );
}

/**
 * The privileges of Pro that the card lists.
 *
 * The list is a choice of what to show; the words live in the dictionary, so
 * the copy of a privilege exists in exactly one place.
 */
const PRO_BENEFITS: readonly {
  icon: "scan-outline" | "body-outline" | "pulse-outline";
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
}[] = [
  {
    icon: "scan-outline",
    titleKey: "subscription.proBenefits.scanTitle",
    bodyKey: "subscription.proBenefits.scanBody",
  },
  {
    icon: "body-outline",
    titleKey: "subscription.proBenefits.formTitle",
    bodyKey: "subscription.proBenefits.formBody",
  },
  {
    icon: "pulse-outline",
    titleKey: "subscription.proBenefits.reportTitle",
    bodyKey: "subscription.proBenefits.reportBody",
  },
];

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: FeatureSpacing.xl,
  },
  content: {
    paddingHorizontal: FeatureSpacing.lg,
    gap: FeatureSpacing.md,
  },
  header: {
    gap: 2,
  },
  title: {
    ...Typography.heading,
  },
  subtitle: {
    ...Typography.small,
  },
  card: {
    borderWidth: 1,
    borderRadius: FeatureRadius.lg,
    padding: FeatureSpacing.lg,
    gap: FeatureSpacing.sm,
  },
  planHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: FeatureSpacing.sm,
  },
  planText: {
    flex: 1,
    gap: 2,
  },
  planName: {
    ...Typography.title,
  },
  planActions: {
    flexDirection: "row",
    gap: FeatureSpacing.sm,
    marginTop: FeatureSpacing.xs,
  },
  planButton: {
    flex: 1,
  },
  referralCard: {
    borderWidth: 1,
    borderRadius: FeatureRadius.xl,
    padding: FeatureSpacing.lg,
    gap: FeatureSpacing.sm,
  },
  programHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: FeatureSpacing.sm,
  },
  programBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: FeatureRadius.pill,
    paddingHorizontal: FeatureSpacing.sm,
    paddingVertical: 4,
  },
  programBadgeText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  headline: {
    ...Typography.title,
  },
  accentHeadline: {
    ...Typography.title,
    fontWeight: "800",
  },
  body: {
    ...Typography.small,
  },
  codeCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: FeatureSpacing.sm,
    borderWidth: 1,
    borderRadius: FeatureRadius.lg,
    padding: FeatureSpacing.md,
    marginTop: FeatureSpacing.xs,
  },
  codeText: {
    flex: 1,
    gap: 2,
  },
  codeLabel: {
    ...Typography.caption,
  },
  code: {
    ...Typography.metric,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: 4,
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: FeatureRadius.md,
    paddingHorizontal: FeatureSpacing.md,
    paddingVertical: FeatureSpacing.sm,
    minHeight: 44,
  },
  copyText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  shareButton: {
    marginTop: FeatureSpacing.xs,
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: FeatureSpacing.md,
    marginTop: FeatureSpacing.xs,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statDivider: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  redeemHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.sm,
  },
  redeemIcon: {
    width: 28,
    height: 28,
    borderRadius: FeatureRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  redeemTitle: {
    ...Typography.label,
    fontWeight: "700",
  },
  redeemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.sm,
    marginTop: FeatureSpacing.xs,
  },
  input: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: FeatureRadius.md,
    paddingHorizontal: FeatureSpacing.md,
    letterSpacing: 3,
  },
  redeemButton: {
    minHeight: 48,
  },
  benefitsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: FeatureSpacing.sm,
  },
  benefitsTitle: {
    ...Typography.caption,
    fontWeight: "700",
    letterSpacing: 1,
  },
  unlockBadge: {
    borderWidth: 1,
    borderRadius: FeatureRadius.sm,
    paddingHorizontal: FeatureSpacing.sm,
    paddingVertical: 2,
  },
  benefit: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: FeatureSpacing.md,
    borderWidth: 1,
    borderRadius: FeatureRadius.md,
    padding: FeatureSpacing.sm,
    marginTop: FeatureSpacing.xs,
  },
  benefitIcon: {
    width: 32,
    height: 32,
    borderRadius: FeatureRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  benefitText: {
    flex: 1,
    gap: 2,
  },
  benefitTitle: {
    ...Typography.small,
    fontWeight: "700",
  },
  hint: {
    ...Typography.caption,
  },
  muted: {
    ...Typography.small,
  },
  loading: {
    marginVertical: FeatureSpacing.lg,
  },
  pressed: {
    opacity: 0.7,
  },
});
