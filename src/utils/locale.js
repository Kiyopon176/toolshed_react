// Current formatting locale for dates and numbers.
// Set by the I18nProvider whenever the language changes, so pure helpers
// (formatDate, formatMoney) can stay free of React.
export const INTL_LOCALES = { en: 'en-GB', ru: 'ru-RU', kk: 'kk-KZ' };

let current = 'en-GB';

export function setFormatLocale(lang) {
  current = INTL_LOCALES[lang] || 'en-GB';
}

export const formatLocale = () => current;
