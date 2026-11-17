import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import type { CoachChatMessage } from "@aivo/types";
import { paletteFor } from "@aivo/theme";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { ScreenHeader } from "@/components/screen-header";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { FeaturePaywall } from "@/features/billing/components/feature-paywall";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useCoachConversation } from "../hooks/use-coach-chat";

/**
 * One conversation of the coach.
 *
 * The screen shows the messages of the conversation and lets the user ask a
 * question. The answer comes from the server, which owns the conversation and
 * the facts the coach may talk about.
 */
export function CoachConversationScreen({
  conversationId,
}: {
  conversationId: string;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  const conversation = useCoachConversation(conversationId);
  const [question, setQuestion] = useState("");

  const listRef = useRef<FlatList<CoachChatMessage> | null>(null);

  useEffect(() => {
    if (conversation.messages.length > 0) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [conversation.messages.length]);

  const send = useCallback(async () => {
    const sent = await conversation.send(question);

    if (sent) {
      setQuestion("");
    }
  }, [conversation, question]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: colors.canvas }]}
    >
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + FeatureSpacing.lg },
        ]}
      >
        <ScreenHeader
          description={t("coach.chat.greeting")}
          eyebrow={t("navigation.coach")}
          title={t("coach.chat.title")}
        />
      </View>

      {conversation.loadState === "loading" ? (
        <AivoText
          style={[styles.state, { color: colors.muted }]}
          testID="coach-chat-loading"
        >
          {t("common.loading")}
        </AivoText>
      ) : null}

      {conversation.loadState === "error" ? (
        <View style={styles.state}>
          <ErrorState
            onRetry={conversation.refresh}
            retryLabel={t("common.tryAgain")}
            testID="coach-chat-error"
            title={conversation.errorMessage ?? t("coach.loadFailed")}
          />
        </View>
      ) : null}

      {conversation.loadState === "ready" && conversation.messages.length === 0 ? (
        <View style={styles.state}>
          <EmptyState
            description={t("coach.chat.emptyHint")}
            testID="coach-chat-empty"
            title={t("coach.chat.empty")}
          />
        </View>
      ) : null}

      {conversation.messages.length > 0 ? (
        <FlatList
          contentContainerStyle={styles.messages}
          data={conversation.messages}
          keyExtractor={(message) => message.id}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: true })
          }
          ref={listRef}
          renderItem={({ item }) => <MessageBubble message={item} />}
        />
      ) : null}

      {conversation.aiUnavailable ? (
        <AivoText
          style={[styles.notice, { color: colors.muted }]}
          testID="coach-chat-ai-unavailable"
        >
          {t("coach.chat.aiUnavailable")}
        </AivoText>
      ) : null}

      <FeaturePaywall
        reason={conversation.paywallReason}
        testID="coach-conversation-paywall"
      />

      {conversation.sendError ? (
        <AivoText
          accessibilityLiveRegion="polite"
          style={[styles.error, { color: colors.danger }]}
          testID="coach-chat-send-error"
        >
          {conversation.sendError}
        </AivoText>
      ) : null}

      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.canvas,
            paddingBottom: insets.bottom + FeatureSpacing.md,
          },
        ]}
      >
        <AivoInput
          accessibilityLabel={t("coach.chat.placeholder")}
          editable={!conversation.isSending}
          onChangeText={setQuestion}
          onSubmitEditing={() => void send()}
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
          value={question}
        />

        <Pressable
          accessibilityLabel={
            conversation.isSending
              ? t("coach.chat.sendingLabel")
              : t("coach.chat.send")
          }
          accessibilityRole="button"
          disabled={conversation.isSending || question.trim().length === 0}
          onPress={() => void send()}
          style={({ pressed }) => [
            styles.send,
            {
              backgroundColor:
                !conversation.isSending && question.trim().length > 0
                  ? colors.brand
                  : colors.mist,
            },
            pressed ? styles.pressed : null,
          ]}
          testID="coach-chat-send"
        >
          {conversation.isSending ? (
            <AivoText style={[styles.sending, { color: colors.muted }]}>
              {t("coach.chat.sending")}
            </AivoText>
          ) : (
            <Ionicons
              color={
                question.trim().length > 0 ? colors.onBrandSurface : colors.muted
              }
              name="arrow-up"
              size={18}
            />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

/**
 * One message of the conversation.
 *
 * The question of the user and the answer of the coach never look the same:
 * the user reads their own message, the coach reads the answer.
 */
function MessageBubble({ message }: { message: CoachChatMessage }) {
  const { mode } = useThemeMode();
  const { t } = useLocale();
  const colors = paletteFor(mode);

  const isUser = message.role === "user";

  return (
    <View
      style={[styles.message, isUser ? styles.messageUser : null]}
      testID={`coach-chat-message-${message.role}`}
    >
      <AivoText style={[styles.role, { color: colors.brand }]}>
        {isUser ? t("coach.chat.you") : t("coach.chat.coach")}
      </AivoText>

      <View
        style={[
          styles.bubble,
          isUser
            ? { backgroundColor: colors.mist }
            : { backgroundColor: colors.surface, borderColor: colors.line },
        ]}
      >
        <AivoText style={[styles.content, { color: colors.ink }]}>
          {message.content}
        </AivoText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: FeatureSpacing.lg,
    paddingBottom: FeatureSpacing.md,
  },
  state: {
    paddingHorizontal: FeatureSpacing.lg,
    paddingVertical: FeatureSpacing.lg,
  },
  messages: {
    gap: FeatureSpacing.md,
    paddingHorizontal: FeatureSpacing.lg,
    paddingBottom: FeatureSpacing.md,
  },
  message: {
    gap: FeatureSpacing.xs,
  },
  messageUser: {
    alignItems: "flex-end",
  },
  role: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
  bubble: {
    borderRadius: FeatureRadius.lg,
    borderWidth: 1,
    maxWidth: "88%",
    paddingHorizontal: FeatureSpacing.lg,
    paddingVertical: FeatureSpacing.md,
  },
  content: {
    ...Typography.body,
  },
  notice: {
    ...Typography.caption,
    paddingTop: FeatureSpacing.md,
  },
  error: {
    ...Typography.caption,
    paddingHorizontal: FeatureSpacing.lg,
    paddingBottom: FeatureSpacing.sm,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.sm,
    paddingHorizontal: FeatureSpacing.lg,
    paddingTop: FeatureSpacing.md,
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
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: FeatureSpacing.sm,
  },
  sending: {
    ...Typography.caption,
  },
  pressed: {
    opacity: 0.6,
  },
});
