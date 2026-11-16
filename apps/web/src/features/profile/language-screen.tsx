"use client";

import { SUPPORTED_LOCALES, type Locale } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { Panel } from "@aivo/ui";

import { ProfileScreenShell } from "./profile-shell";

/**
 * The language of the app.
 *
 * The language is stored on the device, like the theme: it follows the
 * visitor from one visit to the next and it never travels to the account.
 * A visitor who reads Vietnamese on a shared device therefore finds the
 * app in Vietnamese again the next day.
 *
 * The selected state is never carried by the color alone: every option
 * carries its own state, so a visitor who cannot distinguish the colors
 * still sees which one is active.
 */
export function LanguageScreen() {
  const { locale, setLocale, t } = useLocale();

  return (
    <ProfileScreenShell
      description={t("settings.preferencesStoredLocally")}
      title={t("settings.language")}
    >
      <Panel title={t("settings.language")}>
        <div
          aria-label={t("settings.language")}
          className="flex flex-wrap gap-2"
          role="radiogroup"
        >
          {SUPPORTED_LOCALES.map((option: Locale) => (
            <LanguageOption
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
      </Panel>
    </ProfileScreenShell>
  );
}

/**
 * One language option.
 */
function LanguageOption({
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
      aria-checked={active}
      className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
        active
          ? "border-brand bg-mist text-brand"
          : "border-line bg-surface text-muted hover:bg-mist/50 hover:text-ink"
      }`}
      onClick={onSelect}
      role="radio"
      type="button"
    >
      {label}
    </button>
  );
}
