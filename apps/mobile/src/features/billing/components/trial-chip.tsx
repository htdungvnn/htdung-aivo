import { Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

import { AivoText } from "@/components/aivo-text";
import { useDashboardColors } from "@/features/dashboard/theme";
import { useLocale } from "@/features/settings/locale-provider";

import { useTrialChip } from "../hooks/use-trial-chip";

/**
 * A compact reminder of the running trial, shown on the Home page.
 *
 * It renders nothing unless the trial is active. The chip is stronger when
 * two days or fewer are left.
 */
export function TrialChip() {
  const model = useTrialChip();
  const router = useRouter();
  const { t } = useLocale();
  const colors = useDashboardColors();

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
          : { backgroundColor: colors.mist, borderColor: colors.line, borderWidth: 1 },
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
  text: { fontSize: 14, fontWeight: "600" },
});
