import { useEffect, useState } from 'react';
import { useToolFilters } from '../hooks/useToolFilters';
import { useDebounce } from '../hooks/useDebounce';
import { useTools } from '../hooks/useTools';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useI18n } from '../i18n/I18nContext';
import { ToolFilters } from '../components/tools/ToolFilters';
import { ToolGrid } from '../components/tools/ToolCard';
import { Pagination } from '../components/ui/Pagination';
import { SkeletonGrid, ErrorState, EmptyState, CachedBanner, Spinner } from '../components/ui/Feedback';

export default function ToolsPage() {
  const { t } = useI18n();
  useDocumentTitle(t('titles.tools'));
  const { params, update, reset, activeFilterCount } = useToolFilters();

  // Local input state for instant typing; the URL (and the request) only change after the debounce.
  const [search, setSearch] = useState(params.q);
  const debouncedSearch = useDebounce(search, 450);

  // Keep the input in sync when the URL changes from outside (back/forward, "Clear all").
  useEffect(() => {
    setSearch(params.q);
  }, [params.q]);

  useEffect(() => {
    if (debouncedSearch.trim() !== params.q) update({ q: debouncedSearch.trim() }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const { data, loading, error, reload, refresh } = useTools(params);
  const items = data?.items || [];

  return (
    <div className="container">
      <header className="page-head">
        <div>
          <h1>{t('tools.title')}</h1>
          <p className="muted">{t('tools.subtitle')}</p>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={refresh} disabled={loading}>
          {t('tools.refresh')}
        </button>
      </header>

      <ToolFilters
        search={search}
        onSearchChange={setSearch}
        params={params}
        onChange={(name, value) => update({ [name]: value })}
        onReset={() => {
          setSearch('');
          reset();
        }}
        activeCount={activeFilterCount}
      />

      <CachedBanner show={data?.fromCache} />

      <div className="results" aria-busy={loading}>
        {loading && data && (
          <div className="results__loading">
            <Spinner size="sm" /> {t('feedback.updating')}
          </div>
        )}
        {error && <ErrorState error={error} onRetry={reload} title={t('tools.loadError')} />}
        {!error && !data && loading && <SkeletonGrid count={params.pageSize > 6 ? 6 : params.pageSize} />}
        {!error && data && items.length === 0 && (
          <EmptyState
            icon="🔎"
            title={t('tools.emptyTitle')}
            action={
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setSearch('');
                  reset();
                }}
              >
                {t('tools.clearFilters')}
              </button>
            }
          >
            {t('tools.emptyText')}
          </EmptyState>
        )}
        {!error && items.length > 0 && <ToolGrid tools={items} />}
      </div>

      {data && (items.length > 0 || params.page > 1) && (
        <Pagination
          page={params.page}
          totalPages={data.totalPages}
          pageSize={params.pageSize}
          total={data.total}
          disabled={loading}
          onPageChange={(page) => {
            update({ page });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onPageSizeChange={(pageSize) => update({ pageSize })}
        />
      )}
    </div>
  );
}
