"use client";

import { SUPPORTED_LOCALES, type Locale } from "@aivo/i18n";
import { useThemeMode } from "./use-theme";
import { useLocale } from "./locale-provider";

/**
 * The appearance and the language settings.
 *
 * Both preferences are stored on the device only. The selected state is
 * never carried by the color alone: every option carries its own state, so
 * a visitor who cannot distinguish the colors still sees which one is
 * active.
 */
export function SettingsMenu() {
  const { mode, setMode } = useThemeMode();
  const { locale, setLocale, t } = useLocale();

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div
        aria-label={t("settings.theme")}
        className="flex items-center gap-1 rounded-full border border-line bg-surface p-1"
        role="group"
      >
        <ThemeButton
          active={mode === "dark"}
          label={t("settings.themeDark")}
          onSelect={() => setMode("dark")}
        />
        <ThemeButton
          active={mode === "light"}
          label={t("settings.themeLight")}
          onSelect={() => setMode("light")}
        />
      </div>

      <div
        aria-label={t("settings.language")}
        className="flex items-center gap-1 rounded-full border border-line bg-surface p-1"
        role="group"
      >
        {SUPPORTED_LOCALES.map((option: Locale) => (
          <LanguageButton
            active={locale === option}
            key={option}
            label={
              option === "vi"
                ? t("settings.languageVi")
                : t("settings.languageEn")
            }
            onSelect={() => setLocale(option)}
          />
        ))}
      </div>
    </div>
  );
}

/** One theme option. */
function ThemeButton({
  active,
  label,
  onSelect,
}: {
  active: boolean;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-mist text-brand"
          : "text-muted hover:bg-mist/50 hover:text-ink"
      }`}
      onClick={onSelect}
      type="button"
    >
      {label}
    </button>
  );
}

/** One language option. */
function LanguageButton({
  active,
  label,
  onSelect,
}: {
  active: boolean;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-mist text-brand"
          : "text-muted hover:bg-mist/50 hover:text-ink"
      }`}
      onClick={onSelect}
      type="button"
    >
      {label}
    </button>
  );
}
