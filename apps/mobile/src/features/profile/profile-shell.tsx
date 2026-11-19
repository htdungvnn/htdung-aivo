import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/screen-header";
import { FeatureSpacing } from "@/constants/feature-scale";
import { MaxContentWidth } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/**
 * The shell of a profile sub-page.
 *
 * Every sub-page of the profile answers the same question in the same way:
 * a title, a sentence that says what the page is for, and then the panels.
 * The shell owns that rhythm, so a sub-page never re-invents the header.
 *
 * The shell handles the safe area on both ends, so a sub-page never has to
 * remember the insets of the device.
 */
export function ProfileScreenShell({
  children,
  description,
  title,
  keyboardAware = false,
}: {
  children: React.ReactNode;
  description: string;
  title: string;
  /** Lifts the content above the keyboard. For a page with fields. */
  keyboardAware?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const colors = useTheme();

  const Container = keyboardAware ? KeyboardAvoidingView : View;
  const containerProps = keyboardAware
    ? { behavior: Platform.OS === "ios" ? ("padding" as const) : undefined }
    : {};

  return (
    <Container
      {...containerProps}
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + FeatureSpacing.xl,
        },
      ]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + FeatureSpacing.xl },
        ]}
      >
        <ScreenHeader description={description} title={title} />

        {children}
      </ScrollView>
    </Container>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    gap: FeatureSpacing.lg,
    // A centered column with a maximum width shrinks to its content unless
    // it is told to fill the screen first: the notifications rendered one
    // letter per line before this width was set.
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    paddingHorizontal: FeatureSpacing.xl,
  },
});
