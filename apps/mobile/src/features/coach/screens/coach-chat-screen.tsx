import { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { FeaturePaywall } from "@/features/billing/components/feature-paywall";
import { usePaywall } from "@/features/billing/hooks/use-paywall";
import { TABBED_CONTENT_TOP } from "@/components/page-tabs-header";
import { CoachSegments } from "@/features/coach/components/coach-segments";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import { askCoach } from "../api";
import { COACH_CHAT_SAMPLES } from "../chat-samples";
import { useCoachConversations } from "../hooks/use-coach-chat";

/**
 * The chat of the coach.
 *
 * The screen answers the question "what should I do and why?". It opens on
 * the greeting of the coach, the field that takes the question and the
 * sample messages, so a user who does not know what to ask still has
 * something to press.
 */
export function CoachChatScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();
  const colors = paletteFor(mode);
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // `read` is stable; the object of the hook is new on every render.
  const { reason: paywallReason, read: readPaywall } = usePaywall();

  const history = useCoachConversations();

  const ask = useCallback(
    async (text: string) => {
      const trimmed = text.trim();

      if (!trimmed || isSending) {
        return;
      }

      const token = await getToken();
      if (!token) {
        return;
      }

      setIsSending(true);
      setErrorMessage(null);

      try {
        // The conversation does not exist yet: the server creates it with the
        // first question and returns its identifier.
        const result = await askCoach(token, { message: trimmed, locale });

        // The conversation is pushed on top of the chat. A replace swapped
        // out the root of the Coach tab, so after the first question there
        // was no way back to the chat to start a new conversation.
        router.push({
          pathname: "/coach/chat/[conversationId]",
          params: { conversationId: result.conversationId },
        });
      } catch (caught) {
        // A locked coach or an exhausted quota is a paywall, not an error.
        if (readPaywall(caught) === null) {
          setErrorMessage(failureMessage(caught, "coach.chat.failed"));
        }
      } finally {
        setIsSending(false);
      }
    },
    [failureMessage, getToken, isSending, locale, readPaywall, router],
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: colors.canvas }]}
    >
      {/* Fixed at the top: the tabs never scroll away. */}
      <CoachSegments />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: TABBED_CONTENT_TOP,
            paddingBottom: insets.bottom + FeatureSpacing.xxl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          canGoBack={false}
          description={t("navigation.question.coach")}
          eyebrow={t("navigation.coach")}
          title={t("coach.chat.greeting")}
        />

        <View style={styles.field}>
          <AivoInput
            accessibilityLabel={t("coach.chat.placeholder")}
            editable={!isSending}
            onChangeText={setQuestion}
            onSubmitEditing={() => void ask(question)}
            placeholder={t("coach.chat.placeholder")}
            placeholderTextColor={colors.muted}
            returnKeyType="send"
            style={[
              styles.input,
              {
                backgroundColor: colors.surface,
                borderColor: colors.line,
                color: colors.ink,
              },
            ]}
            testID="coach-chat-input"
          />

          <Pressable
            accessibilityLabel={
              isSending ? t("coach.chat.sendingLabel") : t("coach.chat.send")
            }
            accessibilityRole="button"
            disabled={isSending || !question.trim()}
            onPress={() => void ask(question)}
            style={({ pressed }) => [
              styles.send,
              {
                backgroundColor:
                  !isSending && question.trim() ? colors.brand : colors.mist,
              },
              pressed ? styles.pressed : null,
            ]}
            testID="coach-chat-send"
          >
            <Ionicons
              color={
                !isSending && question.trim()
                  ? colors.onBrandSurface
                  : colors.muted
              }
              name="arrow-up"
              size={18}
            />
          </Pressable>
        </View>

        <FeaturePaywall reason={paywallReason} testID="coach-chat-paywall" />

        {errorMessage ? (
          <AivoText
            accessibilityLiveRegion="polite"
            style={[styles.error, { color: colors.danger }]}
            testID="coach-chat-error"
          >
            {errorMessage}
          </AivoText>
        ) : null}

        {/*
          The conversations the user already had. They are the way back into a
          conversation the user wants to continue.
        */}
        {history.conversations.length > 0 ? (
          <View style={styles.samples}>
            <AivoText style={[styles.label, { color: colors.muted }]}>
              {t("coach.chat.history")}
            </AivoText>

            {history.conversations.map((conversation) => (
              <Pressable
                accessibilityRole="button"
                key={conversation.id}
                onPress={() =>
                  router.push({
                    pathname: "/coach/chat/[conversationId]",
                    params: { conversationId: conversation.id },
                  })
                }
                style={({ pressed }) => [
                  styles.sample,
                  { backgroundColor: colors.surface, borderColor: colors.line },
                  pressed ? styles.pressed : null,
                ]}
                testID={`coach-chat-conversation-${conversation.id}`}
              >
                <Ionicons color={colors.brand} name="chatbubbles" size={16} />

                <AivoText style={[styles.sampleText, { color: colors.ink }]}>
                  {conversation.title ?? t("coach.chat.newConversation")}
                </AivoText>

                <AivoText style={[styles.count, { color: colors.muted }]}>
                  {t("coach.chat.messages", {
                    count: conversation.messageCount,
                  })}
                </AivoText>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/*
          The sample messages: the questions the user can send with a single
          tap. They are the door into the coach for a user who does not know
          what to write.
        */}
        <View style={styles.samples}>
          <AivoText style={[styles.label, { color: colors.muted }]}>
            {t("coach.chat.samples.title")}
          </AivoText>

          {COACH_CHAT_SAMPLES.map((sample) => (
            <Pressable
              accessibilityRole="button"
              key={sample}
              onPress={() => void ask(t(sample))}
              style={({ pressed }) => [
                styles.sample,
                { backgroundColor: colors.surface, borderColor: colors.line },
                pressed ? styles.pressed : null,
              ]}
              testID={`coach-chat-sample-${sample}`}
            >
              <Ionicons color={colors.brand} name="sparkles" size={16} />

              <AivoText style={[styles.sampleText, { color: colors.ink }]}>
                {t(sample)}
              </AivoText>

              <Ionicons color={colors.muted} name="chevron-forward" size={16} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: FeatureSpacing.lg,
    gap: FeatureSpacing.xl,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.sm,
  },
  input: {
    ...Typography.body,
    flex: 1,
    minHeight: 48,
    borderRadius: FeatureRadius.pill,
    borderWidth: 1,
    paddingHorizontal: FeatureSpacing.lg,
    paddingVertical: FeatureSpacing.sm,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  samples: {
    gap: FeatureSpacing.sm,
  },
  sample: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.sm,
    minHeight: 48,
    borderRadius: FeatureRadius.lg,
    borderWidth: 1,
    paddingHorizontal: FeatureSpacing.lg,
    paddingVertical: FeatureSpacing.sm,
  },
  sampleText: {
    ...Typography.body,
    flex: 1,
  },
  label: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
  count: {
    ...Typography.caption,
  },
  error: {
    ...Typography.caption,
  },
  pressed: {
    opacity: 0.6,
  },
});
