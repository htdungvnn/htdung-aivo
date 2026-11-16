/**
 * The language of the interface.
 *
 * The provider keeps the language of the visitor, hands it to the screens
 * and shares the translation function with them.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  t as translateKey,
  type Locale,
  type TranslationKey,
  type TranslationVars,
} from "@aivo/i18n";

import { readStoredLocale, writeStoredLocale, type LocaleStorage } from "./locale";
import { deviceStorage } from "./storage";

/** The language of the interface and the way to change it. */
export type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey, vars?: TranslationVars) => string;
  isReady: boolean;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

/**
 * Provide the language to the interface.
 *
 * The first render always uses the default language of AIVO, so the stored
 * language is applied right after the mount and no screen ever renders a
 * half-translated frame.
 */
export function LocaleProvider({
  children,
  storage = deviceStorage,
}: {
  children: ReactNode;
  storage?: LocaleStorage;
}) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;

    void readStoredLocale(storage).then((stored) => {
      if (!active) {
        return;
      }
      setLocaleState(stored);
      setIsReady(true);
    });

    return () => {
      active = false;
    };
  }, [storage]);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      void writeStoredLocale(next, storage);
    },
    [storage],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, vars) => translateKey(locale, key, vars),
      isReady,
    }),
    [locale, setLocale, isReady],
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
  isReady: false,
};

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);

  if (context === null) {
    return FALLBACK_LOCALE_CONTEXT;
  }

  return context;
}
