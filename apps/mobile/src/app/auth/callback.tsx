import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { parseExchangeCode } from "@/features/auth/exchange";
import { useAuth } from "@/features/auth/hooks/use-auth";

const INVALID_LINK_MESSAGE =
  "The sign-in link is no longer valid. Please try again.";

/**
 * The OAuth deep-link callback.
 *
 * The Auth Service redirects to `aivo://auth/callback?code=...` after a
 * successful provider login. The code is single use, so it is exchanged for a
 * session exactly once. On Android the same deep link is also observed by the
 * browser session, so the exchange runner deduplicates the two redemptions.
 */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const { completeExchange } = useAuth();
  const params = useLocalSearchParams<{ code?: string }>();

  const [failure, setFailure] = useState<string | null>(null);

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
          router.replace("/");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailure(INVALID_LINK_MESSAGE);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [code, completeExchange, router]);

  const error = failure ?? (code ? null : INVALID_LINK_MESSAGE);

  return (
    <View style={styles.container}>
      <ThemedView style={styles.content}>
        {error ? (
          <>
            <ThemedText type="subtitle">Sign-in failed</ThemedText>
            <Text style={styles.error} testID="auth-callback-error">
              {error}
            </Text>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" />
            <ThemedText type="small" themeColor="textSecondary">
              Finishing sign-in…
            </ThemedText>
          </>
        )}
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
  },
  content: {
    alignItems: "center",
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  error: {
    fontSize: 14,
    color: "#D14343",
    textAlign: "center",
  },
});
