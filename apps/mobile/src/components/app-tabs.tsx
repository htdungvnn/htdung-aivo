import { NativeTabs } from "expo-router/native-tabs";

import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";
import { AIVO_MARK } from "@/features/navigation/navigation";
import { TAB_ICONS } from "@/features/navigation/tab-icons";

import { Colors } from "@/constants/theme";

/**
 * The tab bar of the signed-in area.
 *
 * The bar carries the five primary destinations of the app. The native tab
 * bar is kept, because it is the platform correct bottom navigation on iOS
 * and on Android, and it keeps a navigation stack per destination, so the
 * state of a destination survives a switch to another one.
 *
 * The four generic destinations carry a vector symbol: an SF Symbol on iOS
 * and a Material Symbol on Android. The icons used to be PNG files, so they
 * were never tinted by the theme and the navigation was drawn differently
 * from the navigation of the Web app.
 *
 * The Coach destination carries the AIVO mark instead of a generic robot
 * glyph, because the coach is the face of the product.
 */
export default function AppTabs({ hidden = false }: { hidden?: boolean }) {
  const { mode } = useThemeMode();
  const { t } = useLocale();
  const colors = Colors[mode];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      hidden={hidden}
      labelStyle={{ selected: { color: colors.text } }}
    >
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Label>{t("navigation.home")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={TAB_ICONS.home.sf} md={TAB_ICONS.home.md} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="plan">
        <NativeTabs.Trigger.Label>{t("navigation.plan")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={TAB_ICONS.plan.sf} md={TAB_ICONS.plan.md} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="coach">
        <NativeTabs.Trigger.Label>{t("navigation.coach")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={AIVO_MARK} renderingMode="template" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="meals">
        <NativeTabs.Trigger.Label>
          {t("navigation.meals")}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={TAB_ICONS.meals.sf} md={TAB_ICONS.meals.md} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Label>
          {t("navigation.progress")}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={TAB_ICONS.progress.sf}
          md={TAB_ICONS.progress.md}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>
          {t("navigation.profile")}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={TAB_ICONS.profile.sf}
          md={TAB_ICONS.profile.md}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
