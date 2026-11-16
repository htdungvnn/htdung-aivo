"use client";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useThemeMode } from "@/src/features/settings/use-theme";

import { Panel } from "@aivo/ui";

import { ProfileScreenShell } from "./profile-shell";

/**
 * The appearance of the app.
 *
 * The theme is stored on the device: it follows the visitor from one visit
 * to the next, and it never travels to the account. A device shared by two
 * people therefore shows the theme of the last one who chose it, which is
 * why the setting lives in the profile rather than in the account.
 *
 * The selected state is never carried by the color alone: every option
 * carries its own state, so a visitor who cannot distinguish the colors
 * still sees which one is active.
 */
export function AppearanceScreen() {
  const { t } = useLocale();
  const { mode, setMode } = useThemeMode();

  return (
    <ProfileScreenShell
      description={t("settings.preferencesStoredLocally")}
      title={t("settings.appearance")}
    >
      <Panel title={t("settings.theme")}>
        <div
          aria-label={t("settings.theme")}
          className="flex flex-wrap gap-2"
          role="radiogroup"
        >
          <ThemeOption
            active={mode === "dark"}
            label={t("settings.themeDark")}
            onSelect={() => setMode("dark")}
          />
          <ThemeOption
            active={mode === "light"}
            label={t("settings.themeLight")}
            onSelect={() => setMode("light")}
          />
        </div>
      </Panel>
    </ProfileScreenShell>
  );
}

/**
 * One theme option.
 */
function ThemeOption({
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
