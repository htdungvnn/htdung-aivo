/**
 * The palette of the AI assistant of AIVO.
 *
 * The assistant holds the two views of the destination: the chat and the
 * analysis. Both carry the deep forest field of the app, the same direction
 * as the Home page and the Plan page, so the three pages of the app speak one
 * visual language.
 *
 * The roles come from the shared forest palette of `@aivo/theme`, so a
 * component of the assistant never names a hex and the Web app and the
 * Mobile app read the same values.
 *
 * The workout screens of the coach keep the product palette: they are read
 * while the user is moving, on a bright gym floor, and they carry their own
 * tokens in `theme.ts`. This module is only for the two views of the
 * destination itself.
 */

import { useMemo } from "react";

import { homePaletteFor, type HomePalette } from "@aivo/theme";

import { useThemeMode } from "@/features/settings/theme-provider";

/** The color roles of the assistant. */
export type AssistantColorRoles = HomePalette;

/**
 * Map the shared palette onto the roles of the assistant.
 */
export function assistantColors(mode: "dark" | "light"): AssistantColorRoles {
  return homePaletteFor(mode);
}

/**
 * The colors of the assistant.
 *
 * The hook reads the theme of the app, so the two views follow the
 * preference of the visitor without every component knowing about it.
 */
export function useAssistantColors(): AssistantColorRoles {
  const { mode } = useThemeMode();

  return useMemo(() => assistantColors(mode), [mode]);
}
