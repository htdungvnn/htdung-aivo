"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_LOCALE,
  t as translateKey,
  type Locale,
  type TranslationKey,
  type TranslationVars,
} from "@aivo/i18n";

import { readStoredLocale, writeStoredLocale } from "./locale";

/**
 * The language of the interface.
 *
 * The provider keeps the language of the visitor, hands it to the screens
 * and keeps the `<html lang>` attribute in sync, so assistive technology
 * reads the page in the right language.
 */
type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey, vars?: TranslationVars) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

/**
 * Provide the language to the interface.
 *
 * The provider is a client component, so the layout can stay a server
 * component.
 *
 * The first render always uses the default language of AIVO, so the markup
 * the server produced and the markup the client hydrates are identical. The
 * stored language is applied right after the hydration, and the `<html lang>`
 * attribute follows it.
 */
export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const stored = readStoredLocale();

    setLocaleState(stored);
    document.documentElement.lang = stored;
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    writeStoredLocale(next);
    document.documentElement.lang = next;
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, vars) => translateKey(locale, key, vars),
    }),
    [locale, setLocale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

/**
 * The language of the interface.
 *
 * The hook reads the language from the provider. Outside of the provider it
 * falls back to the default language of AIVO, so a component that is
 * rendered on its own still speaks Vietnamese.
 *
 * The fallback is a single frozen object: a new object on every render would
 * rebuild every callback that depends on the language, and a screen that
 * loads in an effect would reload itself forever.
 */
const FALLBACK_LOCALE_CONTEXT: LocaleContextValue = {
  locale: DEFAULT_LOCALE,
  setLocale: () => undefined,
  t: (key, vars) => translateKey(DEFAULT_LOCALE, key, vars),
};

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);

  if (context === null) {
    return FALLBACK_LOCALE_CONTEXT;
  }

  return context;
}
