import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { authErrorMessage } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { AuthButton } from "@/features/auth/components/auth-button";
import { OtpInput } from "@/features/auth/components/otp-input";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { RESEND_COOLDOWN_SECONDS } from "@/features/auth/constants";
import { validateOtpCode } from "@/features/auth/otp";
import { useReturnPath } from "@/features/auth/hooks/use-return-path";
import { useLocale } from "@/features/settings/locale-provider";
import { useTheme } from "@/hooks/use-theme";

/**
 * The email verification screen.
 *
 * The code is verified by the Auth Service; the app never validates it on its
 * own beyond checking the shape of the input.
 */
export default function VerifyOtpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { locale, t } = useLocale();
  const { state, error, requestCode, verifyCode } = useAuth();
  const { goToReturnPath } = useReturnPath();
  const colors = useTheme();

  const params = useLocalSearchParams<{ email?: string }>();
  const email = typeof params.email === "string" ? params.email : "";

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);

  // The resend cooldown starts as soon as the screen is opened.
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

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
          gap: Spacing.three,
        },
        hero: {
          gap: Spacing.one,
        },
        error: {
          fontSize: 14,
          color: colors.danger,
        },
      }),
    [colors],
  );

  const handleVerify = async (value: string) => {
    if (validateOtpCode(value)) {
      setCodeError(t("auth.invalidCode"));
      return;
    }

    setCodeError(null);
    setIsSubmitting(true);
    try {
      await verifyCode(email, value);
      await goToReturnPath();
    } catch {
      // The error is exposed through the auth context.
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || isBusy) {
      return;
    }
    try {
      await requestCode(email);
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    } catch {
      // The error is exposed through the auth context.
    }
  };

  const resendLabel = useMemo(
    () =>
      secondsLeft > 0
        ? t("auth.resendCodeIn", { seconds: secondsLeft })
        : t("auth.resendCode"),
    [secondsLeft, t],
  );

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
          <ThemedText type="title">{t("auth.checkYourInbox")}</ThemedText>
          <ThemedText type="subtitle" themeColor="textSecondary">
            {email
              ? t("auth.weSentCodeTo", { email })
              : t("auth.weSentYouCode")}
          </ThemedText>
        </ThemedView>

        <OtpInput
          value={code}
          onChange={(value) => {
            setCode(value);
            if (codeError) {
              setCodeError(null);
            }
          }}
          onComplete={(value) => void handleVerify(value)}
          editable={!isBusy}
          testID="verify-otp-input"
        />

        {codeError ? (
          <AivoText style={styles.error} testID="verify-otp-code-error">
            {codeError}
          </AivoText>
        ) : null}

        {error ? (
          <AivoText style={styles.error} testID="verify-otp-error">
            {authErrorMessage(locale, error)}
          </AivoText>
        ) : null}

        <AuthButton
          label={t("auth.verify")}
          onPress={() => void handleVerify(code)}
          disabled={isBusy}
          loading={isSubmitting}
          testID="verify-otp-submit"
        />

        <AuthButton
          label={resendLabel}
          variant="secondary"
          onPress={() => void handleResend()}
          disabled={secondsLeft > 0 || isBusy}
          testID="verify-otp-resend"
        />

        <AuthButton
          label={t("auth.useDifferentEmail")}
          variant="secondary"
          onPress={() => router.replace("/login")}
          disabled={isBusy}
          testID="verify-otp-change-email"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
