import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AivoText } from "@/components/aivo-text";
import { ThemedText } from "@/components/themed-text";
import { Spacing } from "@/constants/theme";
import { AuthButton } from "@/features/auth/components/auth-button";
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
 *
 * A failed exchange is a dead end unless the screen offers a way out: the
 * code cannot be redeemed twice, so the only useful action is to sign in
 * again. The screen always says so and always offers it.
 */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { completeExchange, state } = useAuth();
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
  // A signed-in user who opened an old link keeps their session: the way out
  // is back into the app, not to the sign-in screen.
  const stillSignedIn = hasError && state === "authenticated";

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          // The screen paints its own background: without it the root view
          // shows through, black on every theme.
          backgroundColor: colors.canvas,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: Spacing.four,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
        content: {
          width: "100%",
          maxWidth: 420,
          alignItems: "center",
          gap: Spacing.three,
        },
        title: {
          textAlign: "center",
        },
        error: {
          fontSize: 15,
          lineHeight: 22,
          color: colors.danger,
          textAlign: "center",
        },
        action: {
          alignSelf: "stretch",
          marginTop: Spacing.two,
        },
      }),
    [colors, insets.bottom, insets.top],
  );

  return (
    <View style={styles.container} testID="auth-callback">
      {hasError ? (
        <View accessibilityRole="alert" style={styles.content}>
          <ThemedText style={styles.title} type="subtitle">
            {t("auth.error.OAUTH_FAILED")}
          </ThemedText>
          <AivoText style={styles.error} testID="auth-callback-error">
            {stillSignedIn
              ? t("auth.stillSignedIn")
              : t("auth.error.OAUTH_STATE_INVALID")}
          </AivoText>
          <View style={styles.action}>
            {stillSignedIn ? (
              <AuthButton
                label={t("auth.backToApp")}
                onPress={() => router.replace("/home")}
                testID="auth-callback-back-to-app"
              />
            ) : (
              <AuthButton
                label={t("auth.backToSignIn")}
                onPress={() => router.replace("/login")}
                testID="auth-callback-back"
              />
            )}
          </View>
        </View>
      ) : (
        <View
          accessibilityLabel={t("auth.verifying")}
          accessibilityRole="progressbar"
          style={styles.content}
        >
          <ActivityIndicator color={colors.brand} size="large" />
          <ThemedText themeColor="textSecondary" type="small">
            {t("auth.verifying")}
          </ThemedText>
        </View>
      )}
    </View>
  );
}
