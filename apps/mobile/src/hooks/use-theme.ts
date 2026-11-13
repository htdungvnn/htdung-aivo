/**
 * The theme of the app.
 *
 * The theme follows the preference of the visitor, not the system setting:
 * AIVO is dark by default and the visitor can switch to the light theme.
 */

import { Colors } from "@/constants/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

export function useTheme() {
  const { mode } = useThemeMode();

  return {
    ...Colors[mode],
    mode,
  };
}
