/**
 * The mobile login screen.
 *
 * The screen follows the Stitch mobile design: the mark, the social
 * actions, then the OTP form.
 */

import { vi } from "@aivo/i18n";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AivoMark } from "@/components/aivo-mark";
import { FacebookMark, GoogleMark } from "@/components/provider-marks";
import { useAuth, type AuthErrorCode } from "@/hooks/use-auth";
import { colors } from "@/theme/colors";

/** The countdown before another OTP can be requested. */
const RESEND_SECONDS = 60;

const describeError = (code: AuthErrorCode): string => {
  switch (code) {
    case "RATE_LIMITED":
      return vi.errors.rateLimited;
    case "OTP_INVALID":
      return vi.errors.otpInvalid;
    case "PROVIDER_UNAVAILABLE":
      return vi.errors.providerUnavailable;
    case "INVALID_CREDENTIAL":
      return vi.errors.invalidCredential;
    case "NETWORK":
      return vi.errors.networkError;
    default:
      return vi.errors.unexpected;
  }
};

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { error, requestOtp, signInWithFacebook, signInWithGoogle, status, verifyOtp } =
    useAuth();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  // The countdown stops when the screen is left.
  useEffect(() => {
    if (resendIn <= 0) {
      return;
    }

    const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);

    return () => clearTimeout(timer);
  }, [resendIn]);

  const handleSendOtp = useCallback(async () => {
    const trimmed = email.trim();

    if (!trimmed) {
      return;
    }

    try {
      await requestOtp(trimmed);
      setNotice(vi.errors.otpSent);
      setResendIn(RESEND_SECONDS);
    } catch {
      // The hook already exposes the error.
    }
  }, [email, requestOtp]);

  const handleSubmit = useCallback(async () => {
    const trimmed = email.trim();

    if (!trimmed || code.trim().length !== 6) {
      return;
    }

    try {
      await verifyOtp(trimmed, code.trim());
      router.replace("/");
    } catch {
      // The hook already exposes the error.
    }
  }, [code, email, router, verifyOtp]);

  const handleGoogle = useCallback(async () => {
    try {
      // The credential comes from the identity provider. It is exchanged
      // for a session by the API, which verifies it first.
      const { requestGoogleCredential } = await import("@/services/social-auth");
      const credential = await requestGoogleCredential();

      if (!credential) {
        return;
      }

      await signInWithGoogle(credential);
      router.replace("/");
    } catch {
      // The hook already exposes the error.
    }
  }, [router, signInWithGoogle]);

  const handleFacebook = useCallback(async () => {
    try {
      const { requestFacebookCredential } = await import("@/services/social-auth");
      const credential = await requestFacebookCredential();

      if (!credential) {
        return;
      }

      await signInWithFacebook(credential);
      router.replace("/");
    } catch {
      // The hook already exposes the error.
    }
  }, [router, signInWithFacebook]);

  const busy =
    status === "sending" || status === "verifying" || status === "signing-in";

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + 56,
              paddingBottom: insets.bottom + 24,
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brand}>
            <View style={styles.logoFrame}>
              <AivoMark size={56} />
            </View>
            <Text style={styles.title}>{vi.login.mobileTitle}</Text>
            <Text style={styles.subtitle}>{vi.login.mobileSubtitle}</Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => void handleGoogle()}
              style={({ pressed }) => [
                styles.socialButton,
                pressed && styles.socialButtonPressed,
                busy && styles.disabled,
              ]}
            >
              <GoogleMark />
              <Text style={styles.socialLabel}>{vi.login.continueWithGoogle}</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => void handleFacebook()}
              style={({ pressed }) => [
                styles.socialButton,
                pressed && styles.socialButtonPressed,
                busy && styles.disabled,
              ]}
            >
              <FacebookMark />
              <Text style={styles.socialLabel}>{vi.login.continueWithFacebook}</Text>
            </Pressable>
          </View>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>{vi.login.or}</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>{vi.login.emailLabelMobile}</Text>
              <View style={styles.inputRow}>
                <Text style={styles.inputIcon}>@</Text>
                <TextInput
                  autoCapitalize="none"
                  autoComplete="email"
                  editable={!busy}
                  keyboardType="email-address"
                  onChangeText={setEmail}
                  placeholder={vi.login.emailPlaceholder}
                  placeholderTextColor={`${colors.onSurfaceVariant}80`}
                  style={styles.input}
                  value={email}
                />
              </View>
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>{vi.login.otpLabelMobile}</Text>
                <Text style={styles.hint}>
                  {resendIn > 0 ? vi.errors.otpResendIn(resendIn) : vi.login.otpDigits}
                </Text>
              </View>
              <View style={styles.inputRow}>
                <TextInput
                  autoComplete="one-time-code"
                  editable={!busy}
                  keyboardType="number-pad"
                  maxLength={6}
                  onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))}
                  placeholder={vi.login.otpPlaceholderMobile}
                  placeholderTextColor={`${colors.onSurfaceVariant}80`}
                  style={[styles.input, styles.otpInput]}
                  value={code}
                />
                <Text style={styles.otpIcon}>{vi.icons.check}</Text>
              </View>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{describeError(error.code)}</Text>
              </View>
            ) : null}

            {notice ? (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>{notice}</Text>
              </View>
            ) : null}

            <View style={styles.submitRow}>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void handleSubmit()}
                style={({ pressed }) => [
                  styles.submit,
                  pressed && styles.submitPressed,
                  busy && styles.disabled,
                ]}
              >
                <Text style={styles.submitLabel}>
                  {status === "verifying"
                    ? "Đang xác thực..."
                    : vi.login.submitMobile}
                </Text>
                <Text style={styles.submitIcon}>{vi.icons.arrow}</Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={busy || resendIn > 0}
              onPress={() => void handleSendOtp()}
              style={styles.sendButton}
            >
              <Text
                style={[
                  styles.sendLabel,
                  (busy || resendIn > 0) && styles.disabledLabel,
                ]}
              >
                {status === "sending" ? "Đang gửi..." : vi.login.sendOtpMobile}
              </Text>
            </Pressable>
          </View>

          <Text style={styles.legal}>
            {vi.login.legalConsent(vi.common.appName)}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    alignItems: "center",
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  brand: {
    alignItems: "center",
    marginBottom: 32,
  },
  logoFrame: {
    backgroundColor: "rgba(16,185,129,0.18)",
    borderRadius: 18,
    marginBottom: 12,
    padding: 2,
  },
  title: {
    color: colors.onSurface,
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  subtitle: {
    color: colors.onSurfaceVariant,
    fontSize: 14,
    maxWidth: 280,
    textAlign: "center",
  },
  actions: {
    gap: 8,
    width: "100%",
  },
  socialButton: {
    alignItems: "center",
    backgroundColor: colors.surfaceContainerLow,
    borderColor: colors.outline,
    borderRadius: 8,
    borderCurve: "continuous",
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    height: 48,
    justifyContent: "center",
  },
  socialButtonPressed: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  socialLabel: {
    color: colors.onSurface,
    fontSize: 14,
    fontWeight: "600",
  },
  divider: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    marginVertical: 16,
    width: "100%",
  },
  dividerLine: {
    backgroundColor: colors.outline,
    flex: 1,
    height: 1,
  },
  dividerLabel: {
    color: `${colors.onSurfaceVariant}99`,
    fontSize: 12,
    letterSpacing: 2,
  },
  form: {
    gap: 12,
    width: "100%",
  },
  field: {
    gap: 4,
  },
  labelRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  label: {
    color: colors.onSurfaceVariant,
    fontSize: 12,
    paddingHorizontal: 4,
  },
  hint: {
    color: `${colors.onSurfaceVariant}99`,
    fontSize: 12,
  },
  inputRow: {
    alignItems: "center",
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 8,
    borderCurve: "continuous",
    flexDirection: "row",
    height: 48,
    paddingHorizontal: 12,
  },
  inputIcon: {
    color: `${colors.onSurfaceVariant}99`,
    fontSize: 16,
    marginRight: 8,
  },
  otpIcon: {
    color: `${colors.onSurfaceVariant}66`,
    fontSize: 16,
  },
  input: {
    color: colors.onSurface,
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  otpInput: {
    letterSpacing: 6,
  },
  errorBox: {
    backgroundColor: colors.errorContainer,
    borderRadius: 8,
    borderCurve: "continuous",
    padding: 12,
  },
  errorText: {
    color: colors.onErrorContainer,
    fontSize: 12,
  },
  noticeBox: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 8,
    borderCurve: "continuous",
    padding: 12,
  },
  noticeText: {
    color: colors.success,
    fontSize: 12,
  },
  submitRow: {
    paddingTop: 12,
  },
  submit: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    borderCurve: "continuous",
    flexDirection: "row",
    gap: 8,
    height: 48,
    justifyContent: "center",
  },
  submitPressed: {
    opacity: 0.9,
  },
  submitLabel: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
  submitIcon: {
    color: colors.onPrimary,
    fontSize: 16,
  },
  sendButton: {
    alignItems: "center",
    paddingVertical: 8,
  },
  sendLabel: {
    color: colors.brand,
    fontSize: 13,
    fontWeight: "600",
  },
  disabled: {
    opacity: 0.6,
  },
  disabledLabel: {
    opacity: 0.5,
  },
  legal: {
    color: `${colors.onSurfaceVariant}99`,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 32,
    maxWidth: 320,
    textAlign: "center",
  },
});
