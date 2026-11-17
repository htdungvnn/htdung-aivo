import { Pressable, StyleSheet, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The two views of the AI assistant.
 *
 * The chat answers "what should I do", and the analysis shows what the
 * answer is based on. The two are peers at the root of the tab, so
 * switching replaces one by the other instead of stacking them: the back
 * gesture never walks between the two views.
 */
const SEGMENTS = [
  { id: "chat", href: "/coach", labelKey: "coach.segment.chat" },
  { id: "analysis", href: "/coach/analysis", labelKey: "analysis.title" },
] as const;

export function CoachSegments() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  const active = pathname.startsWith("/coach/analysis") ? "analysis" : "chat";

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.root, { backgroundColor: colors.mist }]}
      testID="coach-segments"
    >
      {SEGMENTS.map((segment) => {
        const selected = segment.id === active;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={segment.id}
            onPress={() => {
              if (!selected) {
                router.replace(segment.href);
              }
            }}
            style={[
              styles.segment,
              selected ? { backgroundColor: colors.brandSurface } : null,
            ]}
            testID={`coach-segment-${segment.id}`}
          >
            <AivoText
              style={[
                styles.label,
                { color: selected ? colors.onBrandSurface : colors.muted },
              ]}
            >
              {t(segment.labelKey)}
            </AivoText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    borderRadius: FeatureRadius.pill,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: FeatureRadius.pill,
  },
  label: {
    ...Typography.label,
  },
});
