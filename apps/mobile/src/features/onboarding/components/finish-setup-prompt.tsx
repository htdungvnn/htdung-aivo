import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { paletteFor } from "@aivo/theme";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { Panel } from "@/components/panel";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useOnboarding } from "../hooks/use-onboarding";
import { canResumeOnboarding } from "../resume";

/**
 * The way back into the onboarding.
 *
 * A user who chose "continue later" reaches the app without a profile, so
 * the missions, the schedule and the nutrition target are empty. Those
 * screens used to say "complete the questions" without a way to do it.
 *
 * The prompt renders nothing once the onboarding is completed, so a screen
 * can always mount it next to its empty state.
 */
export function FinishSetupPrompt({ testID }: { testID?: string }) {
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const { state } = useOnboarding();

  if (!canResumeOnboarding(state)) {
    return null;
  }

  return (
    <Panel testID={testID}>
      <View style={styles.text}>
        <AivoText style={[styles.title, { color: colors.ink }]}>
          {t("onboarding.resume.title")}
        </AivoText>

        <AivoText style={[styles.description, { color: colors.muted }]}>
          {t("onboarding.resume.description")}
        </AivoText>
      </View>

      <Button
        label={t("onboarding.resume.cta")}
        onPress={() => router.push("/onboarding")}
        testID={testID ? `${testID}-action` : undefined}
      />
    </Panel>
  );
}

const styles = StyleSheet.create({
  text: {
    gap: FeatureSpacing.xs,
  },
  title: {
    ...Typography.subheading,
  },
  description: {
    ...Typography.small,
  },
});
