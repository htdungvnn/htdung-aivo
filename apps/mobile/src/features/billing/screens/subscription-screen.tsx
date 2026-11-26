import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { TranslationKey } from "@aivo/i18n";
import {
  entitlementLimitCopy,
  formatPrice,
  planLabel,
  type EntitlementRow,
} from "@aivo/billing-content";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { ReferralPanel } from "@/features/billing/components/referral-panel";
import { SettingsBackButton } from "@/features/settings/components/settings-back-button";
import { SettingsField } from "@/features/settings/components/settings-field";
import { SettingsHeader } from "@/features/settings/components/settings-header";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";

import {
  entitlementRowsOf,
  subscriptionSummaryOf,
  trialPresentationOf,
  useSubscription,
  usageRowsOf,
} from "../hooks/use-subscription";

/**
 * The subscription screen of AIVO.
 *
 * The screen shows what the server decided: the plan the user has right now,
 * the entitlements of that plan, the state of the trial and the usage of the
 * period. The prices come from the catalogue of the API, so a price is never
 * written twice.
 *
 * The mobile app never sells a subscription: a digital plan must go through
 * the in-app purchase of the stores, and the API refuses the IOS and ANDROID
 * channels. The plans are bought on the AIVO web, so the screen compares the
 * plans and points to the web instead of showing a purchase button.
 */
export function SubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, locale } = useLocale();
  const colors = useSettingsColors();
  const state = useSubscription();
  const {
    plans,
    subscription,
    isLoading,
    hasError,
    isBusy,
    notice,
    reload,
    toggleCancellation,
  } = state;

  const summary = subscriptionSummaryOf(state);
  const trial = trialPresentationOf(state);
  const entitlementRows = entitlementRowsOf(state);
  const metered = usageRowsOf(state);
  // The history is a number of days, not a daily quota, so the shared helper
  // chooses the words of every limit.
  const limitText = (row: EntitlementRow): string => {
    const copy = entitlementLimitCopy(row);

    return t(copy.key, copy.values);
  };

  if (isLoading && plans.length === 0) {
    return (
      <SettingsField>
        <View style={styles.centered} testID="subscription-screen">
          <ActivityIndicator color={colors.brand} />
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("subscription.loading")}
          </AivoText>
        </View>
      </SettingsField>
    );
  }

  if (hasError && plans.length === 0) {
    return (
      <SettingsField>
        <View style={styles.centered} testID="subscription-screen">
          <ErrorState
            onRetry={reload}
            retryLabel={t("subscription.retry")}
            testID="subscription-error"
            title={t("subscription.loadFailed")}
          />
        </View>
      </SettingsField>
    );
  }

  const currentPlan = subscription?.effectivePlan ?? "FREE";
  const periodEndIso = subscription?.subscription?.currentPeriodEndsAt ?? null;
  const periodEnd = periodEndIso
    ? new Date(periodEndIso).toLocaleDateString(
        locale === "vi" ? "vi-VN" : "en-US",
      )
    : null;
  const noticeMessage = notice
    ? notice === "BILLING_PROVIDER_UNAVAILABLE"
      ? t("subscription.provider.unavailable")
      : notice === "BILLING_FEATURE_LOCKED"
        ? t("subscription.paywall.featureLocked")
        : notice === "BILLING_QUOTA_EXCEEDED"
          ? t("subscription.paywall.quotaExceeded")
          : t("subscription.error.internal")
    : null;

  return (
    <SettingsField>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
        ]}
        testID="subscription-screen"
      >
        <SettingsBackButton testID="subscription-back" />

        <SettingsHeader
          description={t("subscription.subtitle")}
          title={t("subscription.title")}
        />

      {trial.state === "active" || trial.state === "available" ? (
        <View
          style={[styles.trial, { borderColor: colors.brand }]}
          testID={
            trial.state === "active"
              ? "subscription-trial"
              : "subscription-trial-available"
          }
        >
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("subscription.trial.title")}
          </AivoText>

          <AivoText style={[styles.headline, { color: colors.ink }]}>
            {t(trial.messageKey as TranslationKey, {
              days: trial.daysRemaining ?? 0,
            })}
          </AivoText>
        </View>
      ) : null}

      <View
        style={[styles.notice, { backgroundColor: colors.card }]}
        testID="subscription-web-note"
      >
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("subscription.mobile.webNote")}
        </AivoText>
      </View>

      {noticeMessage ? (
        <View
          style={[styles.notice, { backgroundColor: colors.card }]}
          testID="subscription-notice"
        >
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {noticeMessage}
          </AivoText>
        </View>
      ) : null}

      {plans.map((plan) => {
        const isCurrent = plan.plan === currentPlan;

        return (
          <View
            key={plan.plan}
            style={[
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: isCurrent ? colors.brand : colors.hairline,
                borderWidth: isCurrent ? 2 : 1,
              },
            ]}
            testID={`subscription-plan-${plan.plan}`}
          >
            <AivoText style={[styles.headline, { color: colors.ink }]}>
              {planLabel(plan.plan)}
            </AivoText>

            {summary?.taglineKey && summary.plan === plan.plan ? (
              <AivoText style={[styles.muted, { color: colors.muted }]}>
                {t(summary.taglineKey)}
              </AivoText>
            ) : null}

            {/*
              The price is written once, with its period. It used to be
              printed twice: "79.000đ" and, under it, "79.000đ / tháng".
            */}
            <AivoText style={[styles.price, { color: colors.ink }]}>
              {plan.monthlyPriceVnd === 0
                ? t("subscription.price.free")
                : t("subscription.price.monthly", {
                    price: formatPrice(plan.monthlyPriceVnd),
                  })}
            </AivoText>

            {isCurrent ? (
              <AivoText
                style={[styles.buttonText, { color: colors.brand }]}
                testID={`subscription-current-${plan.plan}`}
              >
                {t("subscription.action.current")}
              </AivoText>
            ) : null}
          </View>
        );
      })}

      {entitlementRows.length > 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.hairline },
          ]}
          testID="subscription-entitlements"
        >
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("subscription.entitlements.title")}
          </AivoText>

          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("subscription.entitlements.subtitle")}
          </AivoText>

          {entitlementRows.map((row) => (
            <View key={row.feature} style={styles.usageRow}>
              <AivoText style={[styles.usageLabel, { color: colors.ink }]}>
                {row.labelKey ? t(row.labelKey) : row.feature}
              </AivoText>

              <AivoText style={[styles.muted, { color: colors.muted }]}>
                {limitText(row)}
              </AivoText>
            </View>
          ))}
        </View>
      ) : null}

      {metered.length > 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.hairline },
          ]}
          testID="subscription-usage"
        >
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("subscription.usage.title")}
          </AivoText>

          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {t("subscription.usage.subtitle")}
          </AivoText>

          {metered.map((usage) => {
            const limit = usage.limit ?? 0;

            return (
              <View key={usage.feature} style={styles.usageRow}>
                <AivoText style={[styles.usageLabel, { color: colors.ink }]}>
                  {usage.labelKey ? t(usage.labelKey) : usage.feature}
                </AivoText>

                <AivoText style={[styles.muted, { color: colors.muted }]}>
                  {t("subscription.usage.used")} {usage.used} / {limit}
                </AivoText>

                <View
                  style={[styles.track, { backgroundColor: colors.hairline }]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <View
                    style={[
                      styles.fill,
                      {
                        backgroundColor: colors.brand,
                        width:
                          limit === 0
                            ? "0%"
                            : `${Math.min(100, Math.round((usage.used / limit) * 100))}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {subscription?.subscription ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.hairline },
          ]}
          testID="subscription-management"
        >
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("subscription.currentPlan")}
          </AivoText>

          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {summary ? t(summary.statusKey) : null}
          </AivoText>

          {subscription.subscription.provider === "sepay" ? (
            <AivoText
              style={[styles.muted, { color: colors.muted }]}
              testID="subscription-prepaid"
            >
              {t("subscription.payment.prepaid", {
                date: periodEnd ?? "",
              })}
            </AivoText>
          ) : (
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isBusy }}
                disabled={isBusy}
                onPress={() => toggleCancellation()}
                style={[styles.retry, { borderColor: colors.hairline }]}
                testID="subscription-toggle-cancellation"
              >
                <AivoText style={[styles.retryText, { color: colors.ink }]}>
                  {subscription.subscription.cancelAtPeriodEnd
                    ? t("subscription.action.resume")
                    : t("subscription.action.cancel")}
                </AivoText>
              </Pressable>
            </View>
          )}
        </View>
      ) : null}

      <ReferralPanel />

      {/*
        The screen of the program.

        The panel above shows the code of the user. The screen carries the
        plan, the program and the privileges of Pro on one page, so the
        panel offers the way to it.
      */}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/profile/referral")}
        style={[styles.referralLink, { borderColor: colors.hairline }]}
        testID="subscription-referral-link"
      >
        <AivoText style={[styles.retryText, { color: colors.ink }]}>
          {t("referral.openProgram")}
        </AivoText>
      </Pressable>
      </ScrollView>
    </SettingsField>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    paddingHorizontal: 16,
    width: "100%",
    maxWidth: 800,
    alignSelf: "center",
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
  },
  headline: {
    fontSize: 18,
    fontWeight: "700",
  },
  price: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    marginTop: 12,
    gap: 8,
  },
  trial: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    marginTop: 12,
    gap: 6,
  },
  notice: {
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  button: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: "center",
    marginTop: 8,
    minHeight: 44,
    justifyContent: "center",
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 16,
  },
  retry: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
  },
  retryText: {
    fontSize: 14,
    fontWeight: "600",
  },
  referralLink: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
    marginTop: 12,
  },
  usageRow: {
    marginTop: 12,
    gap: 4,
  },
  usageLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  track: {
    height: 6,
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 4,
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
});
