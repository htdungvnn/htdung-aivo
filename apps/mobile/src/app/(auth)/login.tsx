import { useRouter } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { AuthButton } from "@/features/auth/components/auth-button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { validateEmail } from "@/features/auth/otp";

/**
 * The sign-in screen.
 *
 * AIVO supports Google, Facebook and email one-time codes only. There is no
 * password field and no Apple sign-in.
 */
export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state, error, errorMessage, requestCode, signInWithProvider } =
    useAuth();

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isBusy = state === "authenticating" || isSubmitting;

  const handleEmailSignIn = async () => {
    const message = validateEmail(email);
    setEmailError(message);
    if (message) {
      return;
    }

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
          <ThemedText type="title">AIVO</ThemedText>
          <ThemedText type="subtitle" themeColor="textSecondary">
            Your AI health coach
          </ThemedText>
        </ThemedView>

        <View style={styles.actions}>
          <AuthButton
            label="Continue with Google"
            variant="secondary"
            onPress={() => void handleProviderSignIn("google")}
            disabled={isBusy}
            loading={isBusy}
            testID="login-google"
          />
          <AuthButton
            label="Continue with Facebook"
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
            or
          </ThemedText>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Email address</Text>
          <TextInput
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              if (emailError) {
                setEmailError(null);
              }
            }}
            placeholder="you@example.com"
            placeholderTextColor="#8A8F98"
            keyboardType="email-address"
            inputMode="email"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            textContentType="emailAddress"
            editable={!isBusy}
            accessibilityLabel="Email address"
            testID="login-email"
            style={[styles.input, emailError ? styles.inputError : null]}
          />
          {emailError ? (
            <Text style={styles.error} testID="login-email-error">
              {emailError}
            </Text>
          ) : null}

          <AuthButton
            label="Email me a code"
            onPress={() => void handleEmailSignIn()}
            disabled={isBusy}
            loading={isSubmitting}
            testID="login-submit"
          />
        </View>

        {error && errorMessage ? (
          <Text style={styles.error} testID="login-error">
            {errorMessage}
          </Text>
        ) : null}

        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={styles.legal}
        >
          By continuing you agree to the AIVO Terms of Service and Privacy
          Policy.
        </ThemedText>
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
    backgroundColor: "#C9CBD1",
  },
  form: {
    gap: Spacing.two,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#11181c",
  },
  input: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#C9CBD1",
    paddingHorizontal: Spacing.three,
    fontSize: 16,
    color: "#11181c",
    backgroundColor: "#ffffff",
  },
  inputError: {
    borderColor: "#D14343",
  },
  error: {
    fontSize: 14,
    color: "#D14343",
  },
  legal: {
    textAlign: "center",
  },
});
