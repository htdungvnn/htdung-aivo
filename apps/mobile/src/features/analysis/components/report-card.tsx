import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";

import { AnalysisRadius, AnalysisSpacing } from "../scale";
import { useAnalysisColors } from "../theme";

/**
 * The card of the report.
 *
 * A card of the report is a block of the forest field: a deep surface with a
 * generous radius and a header that names the subject and the icon of it.
 * The card never carries a sentence of its own: the title and the note come
 * from the caller.
 */
export function ReportCard({
  title,
  note,
  icon,
  trailing,
  children,
  testID,
}: {
  /** The title of the block. */
  title: string;
  /** The line under the title. */
  note?: string;
  /** The icon of the subject of the block. */
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  /** The element at the end of the header row. */
  trailing?: React.ReactNode;
  children: React.ReactNode;
  testID?: string;
}) {
  const colors = useAnalysisColors();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]} testID={testID}>
      <View style={styles.header}>
        <View style={styles.headerTitle}>
          {icon ? (
            <View
              style={[styles.icon, { backgroundColor: colors.surfaceHigh }]}
            >
              <Ionicons color={colors.brand} name={icon} size={16} />
            </View>
          ) : null}

          <View style={styles.titles}>
            <AivoText style={[styles.title, { color: colors.ink }]}>
              {title}
            </AivoText>

            {note ? (
              <AivoText style={[styles.note, { color: colors.muted }]}>
                {note}
              </AivoText>
            ) : null}
          </View>
        </View>

        {trailing}
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: AnalysisRadius.card,
    padding: AnalysisSpacing.lg,
    gap: AnalysisSpacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: AnalysisSpacing.sm,
  },
  headerTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: AnalysisSpacing.sm,
    flexShrink: 1,
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: AnalysisRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  titles: {
    flexShrink: 1,
    gap: 2,
  },
  title: {
    ...Typography.subheading,
    fontWeight: "700",
  },
  note: {
    ...Typography.caption,
  },
});
