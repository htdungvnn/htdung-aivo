import { Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useHomeColors } from "@/features/dashboard/home/theme";
import { useLocale } from "@/features/settings/locale-provider";

import { useTrialChip } from "../hooks/use-trial-chip";

/**
 * A compact reminder of the running trial, shown on the Home page.
 *
 * It renders nothing unless the trial is active. The chip is stronger when
 * two days or fewer are left.
 *
 * The chip lives on the Home page, so it reads the palette of the Home and
 * never the palette of the product: a navy chip on a forest field would
 * look like a hole.
 */
export function TrialChip() {
  const model = useTrialChip();
  const router = useRouter();
  const { t } = useLocale();
  const colors = useHomeColors();

  if (!model) {
    return null;
  }

  const label = t("subscription.trial.chip", { days: model.days });

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="link"
      onPress={() => router.push("/profile/subscription")}
      style={[
        styles.chip,
        model.urgent
          ? { backgroundColor: colors.brandSurface }
          : {
              backgroundColor: colors.surfaceHigh,
              borderColor: colors.line,
              borderWidth: 1,
            },
      ]}
      testID="trial-chip"
    >
      <AivoText
        style={[
          styles.text,
          { color: model.urgent ? colors.onBrand : colors.brand },
        ]}
      >
        {label}
      </AivoText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: "flex-start",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  text: { ...Typography.small, fontWeight: "600" },
});
