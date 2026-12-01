import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProjects } from '../hooks/useProjects';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ProjectCard } from '../components/projects/ProjectCard';
import { ProjectForm } from '../components/projects/ProjectForm';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { PageLoader, ErrorState, EmptyState, CachedBanner } from '../components/ui/Feedback';
import { PROJECT_STATUSES } from '../services/models';
import { dataErrorMessage } from '../services/firestoreHelpers';

/** Secondary entity management: list, create, edit, delete projects. */
export default function ProjectsPage() {
  const { t, tEnum } = useI18n();
  useDocumentTitle(t('titles.projects'));
  const { projects, loading, error, reload, create, update, remove, fromCache } = useProjects();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || '';
  const [editing, setEditing] = useState(null); // project or null
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const creating = searchParams.get('new') === '1';

  const visible = useMemo(() => (statusFilter ? projects.filter((p) => p.status === statusFilter) : projects), [projects, statusFilter]);

  const setParam = (key, value) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: key === 'new' },
    );

  const handleCreate = async (values) => {
    await create(values);
    notify({ key: 'projects.createdToast', params: { title: values.title } });
    setParam('new', '');
  };

  const handleUpdate = async (values) => {
    await update(editing.id, values);
    notify('projects.updatedToast');
    setEditing(null);
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await remove(deleting.id);
      notify({ key: 'projects.deletedToast', params: { title: deleting.title } }, 'info');
      setDeleting(null);
    } catch (e) {
      notify(dataErrorMessage(e), 'error', 6000);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  const tabs = [{ value: '', label: t('common.all') }, ...PROJECT_STATUSES.map((s) => ({ value: s, label: tEnum('projectStatus', s) }))];

  return (
    <div className="container">
      <header className="page-head">
        <div>
          <h1>{t('projects.title')}</h1>
          <p className="muted">{t('projects.subtitle')}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setParam('new', '1')}>
          {t('projects.new')}
        </button>
      </header>

      <div className="tabs" role="tablist" aria-label={t('projects.filterAria')}>
        {tabs.map((s) => (
          <button
            key={s.value}
            type="button"
            role="tab"
            aria-selected={statusFilter === s.value}
            className={`tab${statusFilter === s.value ? ' is-active' : ''}`}
            onClick={() => setParam('status', s.value)}
          >
            {s.label}
            <span className="tab__count">{s.value ? projects.filter((p) => p.status === s.value).length : projects.length}</span>
          </button>
        ))}
      </div>

      <CachedBanner show={fromCache} />
      {loading && !projects.length && <PageLoader label={t('projects.loading')} />}
      {error && <ErrorState error={error} onRetry={reload} title={t('projects.loadError')} />}
      {!loading && !error && projects.length === 0 && (
        <EmptyState
          icon="🗂️"
          title={t('projects.emptyTitle')}
          action={
            <button type="button" className="btn btn--primary" onClick={() => setParam('new', '1')}>
              {t('projects.createFirst')}
            </button>
          }
        >
          {t('projects.emptyText')}
        </EmptyState>
      )}
      {!error && projects.length > 0 && visible.length === 0 && <EmptyState icon="🔎" title={t('projects.noneWithStatus')} />}

      <div className="project-grid">
        {visible.map((p) => (
          <ProjectCard key={p.id} project={p} onEdit={setEditing} onDelete={setDeleting} />
        ))}
      </div>

      <Modal open={creating} title={t('projects.newTitle')} onClose={() => setParam('new', '')}>
        <ProjectForm onSubmit={handleCreate} onCancel={() => setParam('new', '')} submitText={t('projectForm.create')} />
      </Modal>

      <Modal open={Boolean(editing)} title={t('projects.editTitle')} onClose={() => setEditing(null)}>
        {editing && <ProjectForm initial={editing} onSubmit={handleUpdate} onCancel={() => setEditing(null)} />}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('projects.deleteTitle')}
        message={t('projects.deleteMessage', { title: deleting?.title })}
        confirmText={t('common.delete')}
        danger
        busy={busy}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
