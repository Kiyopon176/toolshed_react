import en from './translations/en';
import ru from './translations/ru';
import kk from './translations/kk';
import { INTL_LOCALES } from '../utils/locale';

export const LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'kk', label: 'Қазақша', short: 'KZ' },
];

export const DICTIONARIES = { en, ru, kk };
export const DEFAULT_LANG = 'en';

export const isSupported = (code) => Object.prototype.hasOwnProperty.call(DICTIONARIES, code);

const lookup = (dict, key) => key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict);

/**
 * Creates a translation function for a language.
 *   t('tools.title')
 *   t('common.day', { count: 3 })            → plural form via Intl.PluralRules
 *   t({ key: 'validation.minDays', params })  → descriptor objects (from services/validators)
 *   t('Plain text')                           → unknown keys are returned as-is
 * Falls back to English when a key is missing in the selected language.
 */
export function createTranslator(lang) {
  const dict = DICTIONARIES[lang] || en;
  const plural = new Intl.PluralRules(INTL_LOCALES[lang] || 'en-GB');

  function t(key, params = {}) {
    if (key == null || key === '') return '';
    if (typeof key === 'object') return t(key.key, key.params);
    let value = lookup(dict, key);
    if (value === undefined) value = lookup(en, key);
    if (value === undefined) return key;
    if (value && typeof value === 'object' && !Array.isArray(value) && params.count !== undefined) {
      value = value[plural.select(params.count)] ?? value.other;
    }
    if (typeof value !== 'string') return value;
    return value.replace(/\{(\w+)\}/g, (match, name) => (params[name] !== undefined ? String(params[name]) : match));
  }

  return t;
}

/** Best match for the browser language, e.g. "ru-RU" → "ru", "kk" → "kk". */
export function detectBrowserLanguage() {
  const candidates = typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : [];
  for (const c of candidates) {
    const code = (c || '').slice(0, 2).toLowerCase();
    if (isSupported(code)) return code;
  }
  return DEFAULT_LANG;
}
