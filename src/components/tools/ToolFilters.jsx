import { CATEGORIES, DISTRICTS, CONDITIONS, POWER_SOURCES, PRICE_TIERS, SORT_OPTIONS } from '../../services/models';

function FilterSelect({ label, name, value, options, onChange, allLabel = 'Any' }) {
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

const districtOptions = DISTRICTS.map((d) => ({ value: d, label: d }));

/**
 * Presentational filter panel. Search text is local (debounced by the page);
 * every other control writes straight to the URL through `onChange`.
 */
export function ToolFilters({ search, onSearchChange, params, onChange, onReset, activeCount }) {
  return (
    <section className="filters card" aria-label="Search and filters">
      <div className="filters__search">
        <label htmlFor="tool-search" className="visually-hidden">
          Search tools
        </label>
        <span className="filters__search-icon" aria-hidden="true">
          🔍
        </span>
        <input
          id="tool-search"
          type="search"
          className="input"
          placeholder="Search by tool, brand or task — e.g. “drill”, “Bosch”, “garden”"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="filters__grid">
        <FilterSelect label="Category" name="category" value={params.category} options={CATEGORIES} onChange={onChange} allLabel="All categories" />
        <FilterSelect label="District" name="district" value={params.district} options={districtOptions} onChange={onChange} allLabel="All districts" />
        <FilterSelect label="Condition" name="condition" value={params.condition} options={CONDITIONS} onChange={onChange} />
        <FilterSelect label="Power" name="power" value={params.power} options={POWER_SOURCES} onChange={onChange} />
        <FilterSelect label="Price" name="tier" value={params.tier} options={PRICE_TIERS} onChange={onChange} allLabel="Any price" />
        <label className="filter">
          <span className="filter__label">Sort by</span>
          <select className="input input--sm" value={params.sort} onChange={(e) => onChange('sort', e.target.value)}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="filters__footer">
        <label className="checkbox">
          <input type="checkbox" checked={params.delivery === 'true'} onChange={(e) => onChange('delivery', e.target.checked ? 'true' : '')} />
          <span>🚚 Delivery available</span>
        </label>
        {(activeCount > 0 || params.q) && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={onReset}>
            Clear all{activeCount ? ` (${activeCount})` : ''}
          </button>
        )}
      </div>
    </section>
  );
}
