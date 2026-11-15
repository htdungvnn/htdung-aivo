import type React from "react";
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from "expo-router/ui";
import { Pressable, View, StyleSheet } from "react-native";

import { MaxContentWidth, Spacing } from "@/constants/theme";
import { useLocale } from "@/features/settings/locale-provider";
import { useTheme } from "@/hooks/use-theme";

import { ThemedText } from "./themed-text";

/**
 * The tab bar of the signed-in area on the web.
 *
 * The web build of the app uses the tabs of Expo Router instead of the native
 * tab bar, which does not exist in a browser. The bar carries the same six
 * destinations as the native one, so the information architecture is the same
 * on every platform.
 */
export default function AppTabs() {
  const { t } = useLocale();

  return (
    <Tabs>
      <TabSlot style={{ height: "100%" }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/home" asChild>
            <TabButton>{t("navigation.home")}</TabButton>
          </TabTrigger>
          <TabTrigger name="plan" href="/plan" asChild>
            <TabButton>{t("navigation.plan")}</TabButton>
          </TabTrigger>
          <TabTrigger name="coach" href="/coach" asChild>
            <TabButton>{t("navigation.coach")}</TabButton>
          </TabTrigger>
          <TabTrigger name="meals" href="/meals" asChild>
            <TabButton>{t("navigation.meals")}</TabButton>
          </TabTrigger>
          <TabTrigger name="progress" href="/progress" asChild>
            <TabButton>{t("navigation.progress")}</TabButton>
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton>{t("navigation.profile")}</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({
  children,
  isFocused,
  ref,
  ...props
}: TabTriggerSlotProps) {
  const colors = useTheme();

  return (
    <Pressable
      {...props}
      ref={ref as React.Ref<React.ElementRef<typeof Pressable>>}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <View
        style={[
          styles.tabButtonView,
          {
            backgroundColor: isFocused
              ? colors.backgroundSelected
              : colors.backgroundElement,
          },
        ]}
      >
        <ThemedText
          type="small"
          themeColor={isFocused ? "text" : "textSecondary"}
        >
          {children}
        </ThemedText>
      </View>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  const colors = useTheme();

  return (
    <View {...props} style={styles.tabListContainer}>
      <View
        style={[
          styles.innerContainer,
          { backgroundColor: colors.backgroundElement },
        ]}
      >
        <ThemedText type="smallBold" style={styles.brandText}>
          AIVO
        </ThemedText>

        {props.children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: "absolute",
    width: "100%",
    padding: Spacing.three,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.five,
    flexDirection: "row",
    alignItems: "center",
    flexGrow: 1,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
  },
  brandText: {
    marginRight: "auto",
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
});