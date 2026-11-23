import { StyleSheet, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { PageTabsHeader } from "@/components/page-tabs-header";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { AssistantSpacing } from "../scale";
import { useAssistantColors } from "../theme";

/**
 * The header of the AI assistant.
 *
 * The header carries the two views of the destination, the chat and the
 * analysis, and the avatar of the user. The views are peers, so switching
 * between them replaces one by the other instead of stacking them, and the
 * header sits at the same place on both.
 *
 * The header paints the forest field of the app, so the two views of the
 * destination never sit on a field they do not belong to.
 */
export function AssistantHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLocale();
  const colors = useAssistantColors();

  const isAnalysis = pathname.startsWith("/coach/analysis");

  return (
    <View
      style={[styles.root, { backgroundColor: colors.canvas }]}
      testID="assistant-header"
    >
      <View style={styles.tabs}>
        <PageTabsHeader
          background={colors.canvas}
          onChange={(id) =>
            router.replace(id === "analysis" ? "/coach/analysis" : "/coach")
          }
          palette={{
            track: colors.surfaceHigh,
            pill: colors.brand,
            selected: colors.onBrand,
            muted: colors.muted,
          }}
          tabs={[
            { id: "chat", label: t("coach.segment.chat") },
            { id: "analysis", label: t("analysis.title") },
          ]}
          testID="coach-segment"
          value={isAnalysis ? "analysis" : "chat"}
        />
      </View>

      {/* The avatar of the user, at the end of the bar of the tabs. */}
      <View
        style={[styles.avatar, { backgroundColor: colors.brand }]}
        testID="assistant-avatar"
      >
        <Ionicons color={colors.onBrand} name="person" size={16} />
      </View>
    </View>
  );
}

/**
 * The eyebrow of a view of the assistant.
 *
 * The eyebrow is the small green label above the title of a view. It is one
 * component, so the chat and the analysis never spell the eyebrow
 * differently.
 */
export function AssistantEyebrow({
  children,
  testID,
}: {
  /** The words of the eyebrow. */
  children: string;
  testID?: string;
}) {
  const colors = useAssistantColors();

  return (
    <View style={styles.eyebrowRow} testID={testID}>
      <Ionicons color={colors.brand} name="sparkles" size={14} />
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {children}
      </AivoText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    alignItems: "center",
    gap: AssistantSpacing.md,
    paddingRight: AssistantSpacing.lg,
  },
  tabs: {
    flex: 1,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: AssistantSpacing.xs,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
});
