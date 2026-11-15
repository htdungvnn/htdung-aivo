import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { parseExchangeCode } from "@/features/auth/exchange";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useReturnPath } from "@/features/auth/hooks/use-return-path";
import { useLocale } from "@/features/settings/locale-provider";
import { useTheme } from "@/hooks/use-theme";

/**
 * The OAuth deep-link callback.
 *
 * The Auth Service redirects to `aivo://auth/callback?code=...` after a
 * successful provider login. The code is single use, so it is exchanged for a
 * session exactly once. On Android the same deep link is also observed by the
 * browser session, so the exchange runner deduplicates the two redemptions.
 */
export default function AuthCallbackScreen() {
  const { completeExchange } = useAuth();
  const { goToReturnPath } = useReturnPath();
  const { t } = useLocale();
  const colors = useTheme();
  const params = useLocalSearchParams<{ code?: string }>();

  const [failure, setFailure] = useState(false);

  const code = useMemo(() => {
    const raw = typeof params.code === "string" ? params.code : null;
    if (!raw) {
      return null;
    }
    return parseExchangeCode(raw) ?? raw;
  }, [params.code]);

  useEffect(() => {
    if (!code) {
      return;
    }

    let cancelled = false;

    void completeExchange(code)
      .then(() => {
        if (!cancelled) {
          void goToReturnPath();
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailure(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [code, completeExchange, goToReturnPath]);

  const hasError = failure || !code;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: Spacing.four,
          gap: Spacing.three,
        },
        content: {
          alignItems: "center",
          gap: Spacing.two,
        },
        error: {
          fontSize: 14,
          color: colors.danger,
          textAlign: "center",
        },
      }),
    [colors],
  );

  return (
    <View style={styles.container}>
      <ThemedView style={styles.content}>
        {hasError ? (
          <>
            <ThemedText type="subtitle">
              {t("auth.error.OAUTH_FAILED")}
            </ThemedText>
            <AivoText style={styles.error} testID="auth-callback-error">
              {t("auth.error.OAUTH_STATE_INVALID")}
            </AivoText>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" />
            <ThemedText type="small" themeColor="textSecondary">
              {t("auth.sending")}…
            </ThemedText>
          </>
        )}
      </ThemedView>
    </View>
  );
}
