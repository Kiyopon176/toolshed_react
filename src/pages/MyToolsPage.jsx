import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMyTools } from '../hooks/useMyTools';
import { useOwnerRentals } from '../hooks/useRentals';
import { useUserProfile } from '../hooks/useUserProfile';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ToolForm } from '../components/tools/ToolForm';
import { RentalList } from '../components/rentals/RentalList';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { PageLoader, ErrorState, EmptyState, CachedBanner } from '../components/ui/Feedback';
import { StatCard } from '../components/ui/Stats';
import { categoryIcon } from '../services/models';
import { formatMoney } from '../utils/format';
import { chargedAmount, isOpen } from '../utils/rentalLogic';
import { dataErrorMessage } from '../services/firestoreHelpers';

const TABS = ['requests', 'listings'];
const REQUEST_FILTERS = ['action', 'open', 'all'];

/** Owner side: my listings (CRUD) + incoming rental requests (approve, hand over, accept return). */
export default function MyToolsPage() {
  const { t, tEnum } = useI18n();
  useDocumentTitle(t('titles.myTools'));
  const { notify } = useToast();
  const profile = useUserProfile();
  const { tools, loading, error, reload, create, update, remove, fromCache } = useMyTools();
  const owner = useOwnerRentals();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'requests';
  const filter = REQUEST_FILTERS.includes(searchParams.get('show')) ? searchParams.get('show') : 'action';
  const creating = searchParams.get('new') === '1';
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const setParams = useCallback(
    (changes, replace = false) =>
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
          return next;
        },
        { replace },
      ),
    [setSearchParams],
  );

  const stats = useMemo(() => {
    const rentalsByTool = {};
    owner.rentals.forEach((r) => {
      rentalsByTool[r.toolId] = rentalsByTool[r.toolId] || { open: 0, done: 0 };
      if (isOpen(r)) rentalsByTool[r.toolId].open += 1;
      if (r.status === 'returned') rentalsByTool[r.toolId].done += 1;
    });
    return {
      rentalsByTool,
      earned: owner.rentals.filter((r) => r.status === 'returned').reduce((s, r) => s + chargedAmount(r), 0),
      out: owner.rentals.filter((r) => ['handover', 'active', 'overdue', 'returning'].includes(r.phase)).length,
    };
  }, [owner.rentals]);

  const visibleRequests = useMemo(() => {
    if (filter === 'all') return owner.rentals;
    if (filter === 'open') return owner.rentals.filter(isOpen);
    return owner.rentals.filter((r) => ['requested', 'approved', 'returning'].includes(r.status));
  }, [owner.rentals, filter]);

  const handleCreate = async (values) => {
    const tool = await create(values);
    notify({ key: 'myTools.createdToast', params: { name: tool.name } });
    setParams({ new: '', tab: 'listings' }, true);
  };

  const handleUpdate = async (values) => {
    await update(editing.id, values);
    notify('myTools.updatedToast');
    setEditing(null);
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await remove(deleting.id);
      notify({ key: 'myTools.deletedToast', params: { name: deleting.name } }, 'info');
    } catch (e) {
      notify(dataErrorMessage(e), 'error', 6000);
    } finally {
      setDeleting(null);
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <header className="page-head">
        <div>
          <h1>{t('myTools.title')}</h1>
          <p className="muted">{t('myTools.subtitle')}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setParams({ new: '1' })}>
          {t('myTools.new')}
        </button>
      </header>

      <div className="stat-grid">
        <StatCard label={t('myTools.statListings')} value={tools.length} icon="🧰" />
        <StatCard label={t('myTools.statAction')} value={owner.needsAction} icon="🔔" tone={owner.needsAction ? 'accent' : 'default'} />
        <StatCard label={t('myTools.statOut')} value={stats.out} icon="🤝" />
        <StatCard label={t('myTools.statEarned')} value={formatMoney(stats.earned)} icon="💰" tone="success" />
      </div>

      <div className="tabs" role="tablist" aria-label={t('myTools.tabsAria')}>
        {TABS.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={`tab${tab === value ? ' is-active' : ''}`}
            onClick={() => setParams({ tab: value === 'requests' ? '' : value })}
          >
            {t(`myTools.tabs.${value}`)}
            <span className="tab__count">{value === 'requests' ? owner.needsAction : tools.length}</span>
          </button>
        ))}
      </div>

      {tab === 'requests' && (
        <section>
          <div className="chip-filter" role="group" aria-label={t('myTools.filterAria')}>
            {REQUEST_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`chip${filter === f ? ' is-active' : ''}`}
                aria-pressed={filter === f}
                onClick={() => setParams({ show: f === 'action' ? '' : f }, true)}
              >
                {t(`myTools.filters.${f}`)}
              </button>
            ))}
          </div>
          {owner.loading && !owner.rentals.length && <PageLoader label={t('myTools.loadingRequests')} />}
          {owner.error && <ErrorState error={owner.error} onRetry={owner.reload} />}
          {!owner.loading && !owner.error && visibleRequests.length === 0 && (
            <EmptyState icon="📭" title={t(filter === 'action' ? 'myTools.noAction' : 'myTools.noRequests')}>
              {t('myTools.noRequestsText')}
            </EmptyState>
          )}
          {visibleRequests.length > 0 && <RentalList role="owner" rentals={visibleRequests} busyId={owner.busyId} onAction={owner.run} />}
        </section>
      )}

      {tab === 'listings' && (
        <section>
          <CachedBanner show={fromCache} />
          {loading && !tools.length && <PageLoader label={t('myTools.loading')} />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && tools.length === 0 && (
            <EmptyState
              icon="🛠️"
              title={t('myTools.emptyTitle')}
              action={
                <button type="button" className="btn btn--primary" onClick={() => setParams({ new: '1' })}>
                  {t('myTools.new')}
                </button>
              }
            >
              {t('myTools.emptyText')}
            </EmptyState>
          )}
          <ul className="my-tools">
            {tools.map((tool) => {
              const s = stats.rentalsByTool[tool.id] || { open: 0, done: 0 };
              return (
                <li key={tool.id} className="card my-tool">
                  <img src={tool.image} alt="" width="96" height="60" className="my-tool__img" />
                  <div className="my-tool__main">
                    <Link to={`/tools/${tool.id}`} className="my-tool__title">
                      {tool.name}
                    </Link>
                    <p className="muted small">
                      {categoryIcon(tool.category)} {tEnum('category', tool.category)} · 📍 {tool.district} · {formatMoney(tool.pricePerDay)}
                      {t('common.perDay')}
                    </p>
                    <p className="small">{t('myTools.toolStats', { open: s.open, done: s.done })}</p>
                  </div>
                  <div className="my-tool__actions">
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditing(tool)}>
                      {t('common.edit')}
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm btn--danger-text" onClick={() => setDeleting(tool)}>
                      {t('common.delete')}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Modal open={creating} title={t('myTools.newTitle')} onClose={() => setParams({ new: '' }, true)} size="lg">
        <ToolForm
          defaultDistrict={profile.data?.district}
          onSubmit={handleCreate}
          onCancel={() => setParams({ new: '' }, true)}
          submitText={t('myTools.publish')}
        />
      </Modal>
      <Modal open={Boolean(editing)} title={t('myTools.editTitle')} onClose={() => setEditing(null)} size="lg">
        {editing && <ToolForm initial={editing} onSubmit={handleUpdate} onCancel={() => setEditing(null)} />}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('myTools.deleteTitle')}
        message={t('myTools.deleteMessage', { name: deleting?.name })}
        confirmText={t('common.delete')}
        danger
        busy={busy}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
