import { useI18n } from '../../i18n/I18nContext';

/** Compact EN / RU / KZ switcher. The choice is saved and applied instantly. */
export function LanguageSwitcher() {
  const { lang, setLang, languages, t } = useI18n();
  return (
    <div className="lang-switch" role="group" aria-label={t('nav.language')}>
      {languages.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          title={l.label}
          aria-label={l.label}
          aria-pressed={lang === l.code}
          className={`lang-switch__btn${lang === l.code ? ' is-active' : ''}`}
          onClick={() => setLang(l.code)}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}
