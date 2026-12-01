import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProjects } from '../hooks/useProjects';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ProjectCard } from '../components/projects/ProjectCard';
import { ProjectForm } from '../components/projects/ProjectForm';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { PageLoader, ErrorState, EmptyState, CachedBanner } from '../components/ui/Feedback';
import { PROJECT_STATUSES } from '../services/models';
import { dataErrorMessage } from '../services/firestoreHelpers';

/** Secondary entity management: list, create, edit, delete projects. */
export default function ProjectsPage() {
  useDocumentTitle('My projects');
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
    notify(`Project “${values.title}” created.`);
    setParam('new', '');
  };

  const handleUpdate = async (values) => {
    await update(editing.id, values);
    notify('Project updated.');
    setEditing(null);
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await remove(deleting.id);
      notify(`Project “${deleting.title}” deleted.`, 'info');
      setDeleting(null);
    } catch (e) {
      notify(dataErrorMessage(e), 'error', 6000);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <header className="page-head">
        <div>
          <h1>My projects</h1>
          <p className="muted">Each project has a tool budget. Rentals are charged to it.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setParam('new', '1')}>
          + New project
        </button>
      </header>

      <div className="tabs" role="tablist" aria-label="Filter by status">
        {[{ value: '', label: 'All' }, ...PROJECT_STATUSES].map((s) => (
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
      {loading && !projects.length && <PageLoader label="Loading projects…" />}
      {error && <ErrorState error={error} onRetry={reload} title="Could not load projects" />}
      {!loading && !error && projects.length === 0 && (
        <EmptyState
          icon="🗂️"
          title="No projects yet"
          action={
            <button type="button" className="btn btn--primary" onClick={() => setParam('new', '1')}>
              Create your first project
            </button>
          }
        >
          Start with something like “Paint the kids’ room” and set a tool budget.
        </EmptyState>
      )}
      {!error && projects.length > 0 && visible.length === 0 && <EmptyState icon="🔎" title="No projects with this status" />}

      <div className="project-grid">
        {visible.map((p) => (
          <ProjectCard key={p.id} project={p} onEdit={setEditing} onDelete={setDeleting} />
        ))}
      </div>

      <Modal open={creating} title="New project" onClose={() => setParam('new', '')}>
        <ProjectForm onSubmit={handleCreate} onCancel={() => setParam('new', '')} submitText="Create project" />
      </Modal>

      <Modal open={Boolean(editing)} title="Edit project" onClose={() => setEditing(null)}>
        {editing && <ProjectForm initial={editing} onSubmit={handleUpdate} onCancel={() => setEditing(null)} />}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete project?"
        message={`“${deleting?.title}” will be permanently deleted. Projects with tools still out cannot be deleted.`}
        confirmText="Delete"
        danger
        busy={busy}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
