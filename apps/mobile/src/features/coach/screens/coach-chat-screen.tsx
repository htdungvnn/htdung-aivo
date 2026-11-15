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
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { COACH_CHAT_SAMPLES } from "../chat-samples";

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
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const [question, setQuestion] = useState("");

  const ask = useCallback(
    (text: string) => {
      const trimmed = text.trim();

      if (!trimmed) {
        return;
      }

      router.push({
        pathname: "/coach/chat/[conversationId]",
        params: { conversationId: "new", question: trimmed },
      });
    },
    [router],
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: colors.canvas }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + FeatureSpacing.xl,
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
            editable
            onChangeText={setQuestion}
            onSubmitEditing={() => ask(question)}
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
            accessibilityRole="button"
            disabled={!question.trim()}
            onPress={() => ask(question)}
            style={({ pressed }) => [
              styles.send,
              { backgroundColor: question.trim() ? colors.brand : colors.mist },
              pressed ? styles.pressed : null,
            ]}
            testID="coach-chat-send"
          >
            <Ionicons
              color={question.trim() ? colors.onBrandSurface : colors.muted}
              name="arrow-up"
              size={18}
            />
          </Pressable>
        </View>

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
              onPress={() => ask(t(sample))}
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
  pressed: {
    opacity: 0.6,
  },
});
