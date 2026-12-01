import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createTranslator, detectBrowserLanguage, isSupported, LANGUAGES } from './translate';
import { storageService, STORAGE_KEYS } from '../services/storageService';
import { setFormatLocale } from '../utils/locale';

const I18nContext = createContext(null);

function initialLanguage() {
  const saved = storageService.getJSON(STORAGE_KEYS.language, null);
  const lang = isSupported(saved) ? saved : detectBrowserLanguage();
  setFormatLocale(lang); // before the first render, so dates/money are formatted correctly
  return lang;
}

/**
 * Global language state. The choice is persisted (via storageService) and
 * initially detected from the browser. Exposes `t` for translations and
 * `tEnum` for enum values (categories, statuses…).
 */
export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLanguage);

  const setLang = useCallback((code) => {
    if (!isSupported(code)) return;
    setFormatLocale(code);
    storageService.setJSON(STORAGE_KEYS.language, code);
    setLangState(code);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => {
    const t = createTranslator(lang);
    const tEnum = (group, val) => (val ? t(`enums.${group}.${val}`) : '');
    return { lang, setLang, t, tEnum, languages: LANGUAGES };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Custom hook: { lang, setLang, t, tEnum, languages }. */
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
