import { CATEGORIES, DISTRICTS, CONDITIONS, POWER_SOURCES, PRICE_TIERS, SORT_OPTIONS } from '../../services/models';
import { useI18n } from '../../i18n/I18nContext';

function FilterSelect({ label, name, value, options, onChange, allLabel }) {
  return (
    <label className="filter">
      <span className="filter__label">{label}</span>
      <select className="input input--sm" name={name} value={value} onChange={(e) => onChange(name, e.target.value)}>
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Presentational filter panel. Search text is local (debounced by the page);
 * every other control writes straight to the URL through `onChange`.
 */
export function ToolFilters({ search, onSearchChange, params, onChange, onReset, activeCount }) {
  const { t, tEnum } = useI18n();
  const opts = (group, values) => values.map((v) => ({ value: v, label: tEnum(group, v) }));

  return (
    <section className="filters card" aria-label={t('tools.filtersAria')}>
      <div className="filters__search">
        <label htmlFor="tool-search" className="visually-hidden">
          {t('tools.searchLabel')}
        </label>
        <span className="filters__search-icon" aria-hidden="true">
          🔍
        </span>
        <input
          id="tool-search"
          type="search"
          className="input"
          placeholder={t('tools.searchPlaceholder')}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="filters__grid">
        <FilterSelect
          label={t('tools.category')}
          name="category"
          value={params.category}
          options={CATEGORIES.map((c) => ({ value: c.value, label: `${c.icon} ${tEnum('category', c.value)}` }))}
          onChange={onChange}
          allLabel={t('tools.allCategories')}
        />
        <FilterSelect
          label={t('tools.district')}
          name="district"
          value={params.district}
          options={DISTRICTS.map((d) => ({ value: d, label: d }))}
          onChange={onChange}
          allLabel={t('tools.allDistricts')}
        />
        <FilterSelect label={t('tools.condition')} name="condition" value={params.condition} options={opts('condition', CONDITIONS)} onChange={onChange} allLabel={t('tools.any')} />
        <FilterSelect label={t('tools.power')} name="power" value={params.power} options={opts('power', POWER_SOURCES)} onChange={onChange} allLabel={t('tools.any')} />
        <FilterSelect label={t('tools.price')} name="tier" value={params.tier} options={opts('tier', PRICE_TIERS)} onChange={onChange} allLabel={t('tools.anyPrice')} />
        <label className="filter">
          <span className="filter__label">{t('tools.sortBy')}</span>
          <select className="input input--sm" value={params.sort} onChange={(e) => onChange('sort', e.target.value)}>
            {SORT_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {tEnum('sort', o)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="filters__footer">
        <label className="checkbox">
          <input type="checkbox" checked={params.delivery === 'true'} onChange={(e) => onChange('delivery', e.target.checked ? 'true' : '')} />
          <span>{t('tools.delivery')}</span>
        </label>
        {(activeCount > 0 || params.q) && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={onReset}>
            {t('tools.clearAll')}
            {activeCount ? ` (${activeCount})` : ''}
          </button>
        )}
      </div>
    </section>
  );
}
