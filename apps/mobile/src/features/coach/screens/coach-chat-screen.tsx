import { useCallback, useRef, useState } from "react";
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
import { TABBED_CONTENT_TOP } from "@/components/page-tabs-header";
import { FeaturePaywall } from "@/features/billing/components/feature-paywall";
import { usePaywall } from "@/features/billing/hooks/use-paywall";
import { Typography } from "@/constants/typography";
import { relativeTimeKey } from "@aivo/i18n";
import { useLocale } from "@/features/settings/locale-provider";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import { AssistantEyebrow, AssistantHeader } from "../assistant/components/assistant-header";
import { AssistantRadius, AssistantSpacing } from "../assistant/scale";
import { useAssistantColors } from "../assistant/theme";
import { COACH_CHAT_SAMPLES } from "@aivo/coach-content";

import { askCoach } from "../api";
import { COACH_SAMPLE_ICONS } from "../sample-icons";
import { useCoachConversations } from "../hooks/use-coach-chat";

/**
 * The chat of the coach.
 *
 * The screen answers the question "what should I do and why?". It opens on
 * the greeting of the coach, the field that takes the question and the
 * sample messages, so a user who does not know what to ask still has
 * something to press.
 *
 * The screen carries the deep forest field of the app, the same direction as
 * the Home page and the Plan page, so the three pages of the app speak one
 * visual language.
 */
export function CoachChatScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { locale, t } = useLocale();
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();
  const colors = useAssistantColors();
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // `read` is stable; the object of the hook is new on every render.
  const { reason: paywallReason, read: readPaywall } = usePaywall();

  const history = useCoachConversations();

  /**
   * The guard of the double tap.
   *
   * The state of the question arrives on the next render, so two taps in the
   * same frame would both pass the check of the state. The lock answers in
   * the same frame, so the second tap is refused.
   */
  const sending = useRef(false);

  /**
   * The moment a conversation happened, in the language of the visitor.
   *
   * The helper of the shared package names the distance between the moment
   * and now, so the row never shows a raw timestamp.
   */
  const relativeLabel = useCallback(
    (moment: string) => {
      const relative = relativeTimeKey(locale, moment);

      return relative.vars ? t(relative.key, relative.vars) : t(relative.key);
    },
    [locale, t],
  );

  const ask = useCallback(
    async (text: string) => {
      const trimmed = text.trim();

      if (!trimmed || sending.current) {
        return;
      }

      const token = await getToken();
      if (!token) {
        return;
      }

      sending.current = true;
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
        sending.current = false;
        setIsSending(false);
      }
    },
    [failureMessage, getToken, locale, readPaywall, router],
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: colors.canvas }]}
    >
      {/* Fixed at the top: the tabs never scroll away. */}
      <AssistantHeader />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: TABBED_CONTENT_TOP,
            paddingBottom: insets.bottom + AssistantSpacing.xxl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <AssistantEyebrow testID="coach-chat-eyebrow">
            {t("coach.chat.eyebrow")}
          </AssistantEyebrow>

          <AivoText style={[styles.title, { color: colors.ink }]}>
            {t("coach.chat.greeting")}
          </AivoText>

          <AivoText style={[styles.subtitle, { color: colors.muted }]}>
            {t("coach.chat.question")}
          </AivoText>
        </View>

        <View
          style={[
            styles.field,
            { backgroundColor: colors.surfaceHigh },
          ]}
          testID="coach-chat-field"
        >
          <View style={styles.fieldIcon}>
            <Ionicons color={colors.brand} name="sparkles" size={20} />
          </View>

          <AivoInput
            accessibilityLabel={t("coach.chat.placeholder")}
            editable={!isSending}
            onChangeText={setQuestion}
            onSubmitEditing={() => void ask(question)}
            placeholder={t("coach.chat.placeholder")}
            placeholderTextColor={colors.muted}
            returnKeyType="send"
            style={[styles.input, { color: colors.ink }]}
            testID="coach-chat-input"
            value={question}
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
                  !isSending && question.trim()
                    ? colors.brandSurface
                    : colors.surfaceHighest,
              },
              pressed ? styles.pressed : null,
            ]}
            testID="coach-chat-send"
          >
            <Ionicons
              color={
                !isSending && question.trim() ? colors.onBrand : colors.muted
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
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <AivoText style={[styles.label, { color: colors.muted }]}>
                {t("coach.chat.history")}
              </AivoText>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/coach/chat")}
                testID="coach-chat-view-all"
              >
                <AivoText style={[styles.link, { color: colors.brand }]}>
                  {t("coach.chat.viewAll")}
                </AivoText>
              </Pressable>
            </View>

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
                  styles.row,
                  { backgroundColor: colors.surfaceLow },
                  pressed ? styles.pressed : null,
                ]}
                testID={`coach-chat-conversation-${conversation.id}`}
              >
                <View
                  style={[
                    styles.rowIcon,
                    { backgroundColor: colors.surfaceHigh },
                  ]}
                >
                  <Ionicons color={colors.brand} name="chatbubble" size={18} />
                </View>

                <View style={styles.rowText}>
                  <AivoText
                    numberOfLines={1}
                    style={[styles.rowTitle, { color: colors.ink }]}
                  >
                    {conversation.title ?? t("coach.chat.newConversation")}
                  </AivoText>

                  <AivoText style={[styles.rowMeta, { color: colors.muted }]}>
                    {t("coach.chat.messages", {
                      count: conversation.messageCount,
                    })}
                    {" · "}
                    {relativeLabel(conversation.updatedAt)}
                  </AivoText>
                </View>

                <Ionicons color={colors.muted} name="chevron-forward" size={18} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {/*
          The sample messages: the questions the user can send with a single
          tap. They are the door into the coach for a user who does not know
          what to write.
        */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AivoText style={[styles.label, { color: colors.muted }]}>
              {t("coach.chat.samples.title")}
            </AivoText>

            <Ionicons color={colors.brand} name="flash" size={16} />
          </View>

          {COACH_CHAT_SAMPLES.map((sample) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isSending }}
              disabled={isSending}
              key={sample.key}
              onPress={() => void ask(t(sample.key))}
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: colors.surfaceLow },
                pressed ? styles.pressed : null,
                isSending ? styles.disabled : null,
              ]}
              testID={`coach-chat-sample-${sample.key}`}
            >
              <View
                style={[styles.rowIconRound, { backgroundColor: colors.surface }]}
              >
                <Ionicons
                  color={colors.brand}
                  name={COACH_SAMPLE_ICONS[sample.subject]}
                  size={16}
                />
              </View>

              <View style={styles.rowText}>
                <AivoText style={[styles.rowBody, { color: colors.ink }]}>
                  {t(sample.key)}
                </AivoText>

                {sample.suggested ? (
                  <View
                    style={[
                      styles.tag,
                      { backgroundColor: colors.surfaceHighest },
                    ]}
                  >
                    <AivoText style={[styles.tagText, { color: colors.brand }]}>
                      {t("coach.chat.suggested")}
                    </AivoText>
                  </View>
                ) : null}
              </View>

              <Ionicons color={colors.muted} name="arrow-forward" size={16} />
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
    paddingHorizontal: AssistantSpacing.lg,
    gap: AssistantSpacing.xl,
  },
  hero: {
    gap: AssistantSpacing.xs,
  },
  title: {
    ...Typography.heading,
  },
  subtitle: {
    ...Typography.small,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: AssistantSpacing.sm,
    borderRadius: AssistantRadius.lg,
    paddingHorizontal: AssistantSpacing.md,
    paddingVertical: AssistantSpacing.xs,
  },
  fieldIcon: {
    paddingLeft: AssistantSpacing.xs,
  },
  input: {
    ...Typography.body,
    flex: 1,
    minHeight: 44,
    paddingVertical: AssistantSpacing.sm,
  },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    gap: AssistantSpacing.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AssistantSpacing.sm,
  },
  label: {
    ...Typography.eyebrow,
  },
  link: {
    ...Typography.caption,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: AssistantSpacing.md,
    minHeight: 56,
    borderRadius: AssistantRadius.lg,
    paddingHorizontal: AssistantSpacing.md,
    paddingVertical: AssistantSpacing.sm,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: AssistantRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconRound: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...Typography.body,
    fontWeight: "600",
  },
  rowBody: {
    ...Typography.small,
    fontWeight: "500",
  },
  rowMeta: {
    ...Typography.caption,
  },
  tag: {
    alignSelf: "flex-start",
    borderRadius: AssistantRadius.pill,
    paddingHorizontal: AssistantSpacing.sm,
    paddingVertical: 2,
  },
  tagText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  error: {
    ...Typography.caption,
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.5,
  },
});
