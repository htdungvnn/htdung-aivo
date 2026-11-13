import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { AuthButton } from "@/features/auth/components/auth-button";
import { OtpInput } from "@/features/auth/components/otp-input";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { RESEND_COOLDOWN_SECONDS } from "@/features/auth/constants";
import { validateOtpCode } from "@/features/auth/otp";

/**
 * The email verification screen.
 *
 * The code is verified by the Auth Service; the app never validates it on its
 * own beyond checking the shape of the input.
 */
export default function VerifyOtpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state, error, errorMessage, requestCode, verifyCode } = useAuth();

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

  const handleVerify = async (value: string) => {
    const message = validateOtpCode(value);
    setCodeError(message);
    if (message) {
      return;
    }

    setIsSubmitting(true);
    try {
      await verifyCode(email, value);
      router.replace("/");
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
    () => (secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"),
    [secondsLeft],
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
          <ThemedText type="title">Check your inbox</ThemedText>
          <ThemedText type="subtitle" themeColor="textSecondary">
            {email
              ? `We sent a 6-digit code to ${email}.`
              : "We sent you a 6-digit code."}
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
          <Text style={styles.error} testID="verify-otp-code-error">
            {codeError}
          </Text>
        ) : null}

        {error && errorMessage ? (
          <Text style={styles.error} testID="verify-otp-error">
            {errorMessage}
          </Text>
        ) : null}

        <AuthButton
          label="Verify"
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
          label="Use a different email"
          variant="secondary"
          onPress={() => router.replace("/login")}
          disabled={isBusy}
          testID="verify-otp-change-email"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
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
    color: "#D14343",
  },
});
