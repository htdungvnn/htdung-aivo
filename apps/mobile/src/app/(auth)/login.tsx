import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { authErrorMessage } from "@aivo/i18n";

import { AivoInput } from "@/components/aivo-input";
import { AivoLogo } from "@/components/aivo-logo";
import { AivoText } from "@/components/aivo-text";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { AuthButton } from "@/features/auth/components/auth-button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { validateEmail } from "@/features/auth/otp";
import { useLocale } from "@/features/settings/locale-provider";
import { useTheme } from "@/hooks/use-theme";

/**
 * The sign-in screen.
 *
 * AIVO supports Google, Facebook and email one-time codes only. There is no
 * password field and no Apple sign-in.
 */
export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { locale, t } = useLocale();
  const { state, error, requestCode, signInWithProvider } = useAuth();
  const colors = useTheme();

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isBusy = state === "authenticating" || isSubmitting;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: colors.canvas,
        },
        content: {
          flexGrow: 1,
          paddingHorizontal: Spacing.four,
          gap: Spacing.four,
        },
        hero: {
          gap: Spacing.one,
        },
        actions: {
          gap: Spacing.three,
        },
        divider: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.three,
        },
        dividerLine: {
          flex: 1,
          height: StyleSheet.hairlineWidth,
          backgroundColor: colors.line,
        },
        form: {
          gap: Spacing.two,
        },
        label: {
          fontSize: 14,
          fontWeight: "600",
          color: colors.ink,
        },
        input: {
          minHeight: 52,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.line,
          paddingHorizontal: Spacing.three,
          fontSize: 16,
          color: colors.ink,
          backgroundColor: colors.surface,
        },
        inputError: {
          borderColor: colors.danger,
        },
        error: {
          fontSize: 14,
          color: colors.danger,
        },
        legal: {
          textAlign: "center",
        },
      }),
    [colors],
  );

  const handleEmailSignIn = async () => {
    if (validateEmail(email)) {
      setEmailError(t("auth.invalidEmail"));
      return;
    }

    setEmailError(null);
    setIsSubmitting(true);
    try {
      await requestCode(email);
      router.push({ pathname: "/verify-otp", params: { email } });
    } catch {
      // The error is exposed through the auth context.
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProviderSignIn = async (provider: "google" | "facebook") => {
    await signInWithProvider(provider);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.six,
            paddingBottom: insets.bottom + Spacing.four,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedView style={styles.hero}>
          <AivoLogo withName testID="login-logo" />
          <ThemedText type="subtitle" themeColor="textSecondary">
            {t("auth.yourAiHealthCoach")}
          </ThemedText>
        </ThemedView>

        <View style={styles.actions}>
          <AuthButton
            label={t("auth.continueWithGoogle")}
            variant="secondary"
            onPress={() => void handleProviderSignIn("google")}
            disabled={isBusy}
            loading={isBusy}
            testID="login-google"
          />
          <AuthButton
            label={t("auth.continueWithFacebook")}
            variant="secondary"
            onPress={() => void handleProviderSignIn("facebook")}
            disabled={isBusy}
            loading={isBusy}
            testID="login-facebook"
          />
        </View>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <ThemedText type="small" themeColor="textSecondary">
            {t("auth.or")}
          </ThemedText>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.form}>
          <AivoText style={styles.label}>{t("auth.emailLabel")}</AivoText>
          <AivoInput
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              if (emailError) {
                setEmailError(null);
              }
            }}
            placeholder={t("auth.emailPlaceholder")}
            placeholderTextColor={colors.muted}
            keyboardType="email-address"
            inputMode="email"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            textContentType="emailAddress"
            editable={!isBusy}
            accessibilityLabel={t("auth.emailLabel")}
            testID="login-email"
            style={[styles.input, emailError ? styles.inputError : null]}
          />
          {emailError ? (
            <AivoText style={styles.error} testID="login-email-error">
              {emailError}
            </AivoText>
          ) : null}

          <AuthButton
            label={t("auth.emailMeACode")}
            onPress={() => void handleEmailSignIn()}
            disabled={isBusy}
            loading={isSubmitting}
            testID="login-submit"
          />
        </View>

        {error ? (
          <AivoText style={styles.error} testID="login-error">
            {authErrorMessage(locale, error)}
          </AivoText>
        ) : null}

        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={styles.legal}
        >
          {t("auth.legal")}
        </ThemedText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
