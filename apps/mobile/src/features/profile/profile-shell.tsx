import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SettingsBackButton } from "@/features/settings/components/settings-back-button";
import { SettingsField } from "@/features/settings/components/settings-field";
import { SettingsHeader } from "@/features/settings/components/settings-header";
import { FeatureSpacing } from "@/constants/feature-scale";
import { MaxContentWidth } from "@/constants/theme";

/**
 * The shell of a settings sub-page.
 *
 * Every sub-page of the settings answers the same question in the same way:
 * a title, a sentence that says what the page is for, and then the cards of
 * the rows. The shell owns that rhythm, so a sub-page never re-invents the
 * header and every sub-page carries the same forest field.
 *
 * The shell handles the safe area on both ends, so a sub-page never has to
 * remember the insets of the device.
 */
export function ProfileScreenShell({
  children,
  description,
  title,
  keyboardAware = false,
  showBack = true,
}: {
  children: React.ReactNode;
  description: string;
  title: string;
  /** Lifts the content above the keyboard. For a page with fields. */
  keyboardAware?: boolean;
  /** Hides the back affordance, on the page that opens a destination. */
  showBack?: boolean;
}) {
  const insets = useSafeAreaInsets();

  const Container = keyboardAware ? KeyboardAvoidingView : View;
  const containerProps = keyboardAware
    ? { behavior: Platform.OS === "ios" ? ("padding" as const) : undefined }
    : {};

  return (
    <Container {...containerProps} style={styles.container}>
      <SettingsField>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + FeatureSpacing.lg,
              paddingBottom: insets.bottom + FeatureSpacing.xl,
            },
          ]}
        >
          {showBack ? <SettingsBackButton testID="settings-back" /> : null}

          <SettingsHeader description={description} title={title} />

          {children}
        </ScrollView>
      </SettingsField>
    </Container>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    gap: FeatureSpacing.xl,
    // A centered column with a maximum width shrinks to its content unless
    // it is told to fill the screen first: the notifications rendered one
    // letter per line before this width was set.
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    paddingHorizontal: FeatureSpacing.lg,
  },
});
