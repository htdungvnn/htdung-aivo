"use client";

import { Moon, Sun } from "lucide-react";
import { SUPPORTED_LOCALES, type Locale } from "@aivo/i18n";
import { useThemeMode } from "./use-theme";
import { useLocale } from "./locale-provider";

/**
 * The preferences of the landing page header.
 *
 * The header carries two compact controls: a theme toggle and a language
 * switch. Both are preferences, not destinations, so they stay small: a
 * thirty six pixel pill next to the actions, never a pair of large groups
 * that compete with the navigation.
 *
 * The theme toggle shows the theme it moves to, and it carries a tooltip, so
 * a visitor who cannot distinguish the icons still knows what it does. The
 * language switch marks the active language with the accent and with
 * `aria-pressed`, never with the color alone.
 */
export function HeaderPreferences({ className }: { className?: string }) {
  const { mode, setMode } = useThemeMode();
  const { locale, setLocale, t } = useLocale();

  const nextMode = mode === "dark" ? "light" : "dark";
  const themeLabel =
    nextMode === "light" ? t("settings.themeLight") : t("settings.themeDark");

  return (
    <div className={`flex items-center gap-2 ${className ?? ""}`}>
      <button
        aria-label={themeLabel}
        className="grid h-9 w-9 place-items-center rounded-full border border-utility-highest bg-utility-low text-[#aaaaaa] transition-colors hover:border-ember-500/50 hover:text-ember-400"
        onClick={() => setMode(nextMode)}
        title={themeLabel}
        type="button"
      >
        {mode === "dark" ? (
          <Sun aria-hidden="true" size={15} strokeWidth={2} />
        ) : (
          <Moon aria-hidden="true" size={15} strokeWidth={2} />
        )}
      </button>

      <div
        aria-label={t("settings.language")}
        className="flex items-center gap-1 rounded-full border border-utility-highest bg-utility-low px-2.5 py-1 text-xs font-semibold"
        role="group"
      >
        {SUPPORTED_LOCALES.map((option: Locale, index: number) => (
          <span className="flex items-center gap-1" key={option}>
            {index > 0 ? (
              <span aria-hidden="true" className="text-[#636565]">
                |
              </span>
            ) : null}
            <button
              aria-label={
                option === "vi"
                  ? t("settings.languageVi")
                  : t("settings.languageEn")
              }
              aria-pressed={locale === option}
              className={`transition-colors ${
                locale === option
                  ? "text-ember-400"
                  : "text-[#aaaaaa] hover:text-white"
              }`}
              onClick={() => setLocale(option)}
              type="button"
            >
              {option.toUpperCase()}
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
