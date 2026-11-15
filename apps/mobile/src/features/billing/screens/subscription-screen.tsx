import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { SubscriptionPlan } from "@aivo/types";
import { paletteFor } from "@aivo/theme";
import { subscriptionFeatureKey, subscriptionPlanTaglineKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useSubscription } from "../hooks/use-subscription";

/**
 * The subscription screen of AIVO.
 *
 * The screen shows what the server decided: the plan the user has right now,
 * the entitlements of that plan and the usage of the period. The prices come
 * from the catalogue of the API, so a price is never written twice.
 *
 * The purchase itself is not implemented yet: AIVO has no payment provider
 * configured, so the checkout answers with `BILLING_PROVIDER_UNAVAILABLE` and
 * the screen says so instead of pretending to charge a card.
 */
export function SubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const {
    plans,
    subscription,
    usages,
    isLoading,
    hasError,
    isBusy,
    notice,
    reload,
    choosePlan,
    toggleCancellation,
  } = useSubscription();

  if (isLoading && plans.length === 0) {
    return (
      <View
        style={[styles.screen, styles.centered, { backgroundColor: colors.canvas }]}
        testID="subscription-screen"
      >
        <ActivityIndicator color={colors.accent} />
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("subscription.loading")}
        </AivoText>
      </View>
    );
  }

  if (hasError && plans.length === 0) {
    return (
      <View
        style={[styles.screen, styles.centered, { backgroundColor: colors.canvas }]}
        testID="subscription-screen"
      >
        <AivoText style={[styles.title, { color: colors.ink }]}>
          {t("subscription.loadFailed")}
        </AivoText>

        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={[styles.retry, { borderColor: colors.line }]}
          testID="subscription-retry"
        >
          <AivoText style={[styles.retryText, { color: colors.ink }]}>
            {t("subscription.retry")}
          </AivoText>
        </Pressable>
      </View>
    );
  }

  const currentPlan = subscription?.effectivePlan ?? "FREE";
  const metered = usages.filter((usage) => usage.limit !== null);
  const noticeMessage = notice
    ? notice === "BILLING_PROVIDER_UNAVAILABLE"
      ? t("subscription.provider.unavailable")
      : t("subscription.error.internal")
    : null;

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
      style={[styles.screen, { backgroundColor: colors.canvas }]}
      testID="subscription-screen"
    >
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("subscription.title")}
      </AivoText>

      <AivoText style={[styles.muted, { color: colors.muted }]}>
        {t("subscription.subtitle")}
      </AivoText>

      {subscription?.trial.active ? (
        <View
          style={[styles.trial, { borderColor: colors.brand }]}
          testID="subscription-trial"
        >
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("subscription.trial.title")}
          </AivoText>

          <AivoText style={[styles.headline, { color: colors.ink }]}>
            {t("subscription.trial.active", {
              days: subscription.trial.daysRemaining ?? 0,
            })}
          </AivoText>
        </View>
      ) : null}

      {noticeMessage ? (
        <View
          style={[styles.notice, { backgroundColor: colors.surface }]}
          testID="subscription-notice"
        >
          <AivoText style={[styles.muted, { color: colors.muted }]}>
            {noticeMessage}
          </AivoText>
        </View>
      ) : null}

      {plans.map((plan) => {
        const isCurrent = plan.plan === currentPlan;
        const taglineKey = subscriptionPlanTaglineKey(plan.plan);

        return (
          <View
            key={plan.plan}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: isCurrent ? colors.brand : colors.line,
                borderWidth: isCurrent ? 2 : 1,
              },
            ]}
            testID={`subscription-plan-${plan.plan}`}
          >
            <AivoText style={[styles.headline, { color: colors.ink }]}>
              {plan.plan === "FREE"
                ? t("subscription.plan.free")
                : plan.plan === "PLUS"
                  ? t("subscription.plan.plus")
                  : t("subscription.plan.pro")}
            </AivoText>

            {taglineKey ? (
              <AivoText style={[styles.muted, { color: colors.muted }]}>
                {t(taglineKey)}
              </AivoText>
            ) : null}

            <AivoText style={[styles.price, { color: colors.ink }]}>
              {plan.monthlyPriceVnd === 0
                ? t("subscription.price.free")
                : `${new Intl.NumberFormat("vi-VN").format(plan.monthlyPriceVnd)}đ`}
            </AivoText>

            {plan.monthlyPriceVnd > 0 ? (
              <AivoText style={[styles.muted, { color: colors.muted }]}>
                {t("subscription.price.monthly", {
                  price: `${new Intl.NumberFormat("vi-VN").format(plan.monthlyPriceVnd)}đ`,
                })}
              </AivoText>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isCurrent || isBusy }}
              disabled={isCurrent || isBusy}
              onPress={() => choosePlan(plan.plan)}
              style={[
                styles.button,
                {
                  backgroundColor: isCurrent ? "transparent" : colors.accent,
                  borderColor: isCurrent ? colors.line : colors.accent,
                },
              ]}
              testID={`subscription-choose-${plan.plan}`}
            >
              <AivoText
                style={[
                  styles.buttonText,
                  { color: isCurrent ? colors.muted : colors.canvas },
                ]}
              >
                {isCurrent
                  ? t("subscription.action.current")
                  : t("subscription.action.choose")}
              </AivoText>
            </Pressable>
          </View>
        );
      })}

      {metered.length > 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.line },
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
            const key = subscriptionFeatureKey(usage.feature);
            const limit = usage.limit ?? 0;

            return (
              <View key={usage.feature} style={styles.usageRow}>
                <AivoText style={[styles.usageLabel, { color: colors.ink }]}>
                  {key ? t(key) : usage.feature}
                </AivoText>

                <AivoText style={[styles.muted, { color: colors.muted }]}>
                  {t("subscription.usage.used")} {usage.used} / {limit}
                </AivoText>

                <View
                  style={[styles.track, { backgroundColor: colors.line }]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <View
                    style={[
                      styles.fill,
                      {
                        backgroundColor: colors.accent,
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
            { backgroundColor: colors.surface, borderColor: colors.line },
          ]}
          testID="subscription-management"
        >
          <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
            {t("subscription.currentPlan")}
          </AivoText>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isBusy }}
            disabled={isBusy}
            onPress={() => toggleCancellation()}
            style={[styles.retry, { borderColor: colors.line }]}
            testID="subscription-toggle-cancellation"
          >
            <AivoText style={[styles.retryText, { color: colors.ink }]}>
              {subscription.subscription.cancelAtPeriodEnd
                ? t("subscription.action.resume")
                : t("subscription.action.cancel")}
            </AivoText>
          </Pressable>
        </View>
      ) : null}
    </ScrollView>
  );
}

/**
 * The plan of the catalogue, used by the tests of the screen.
 */
export type SubscriptionScreenPlan = SubscriptionPlan;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  content: {
    gap: 12,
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
  title: {
    fontSize: 20,
    fontWeight: "700",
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
