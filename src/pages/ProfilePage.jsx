import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useToast } from '../context/ToastContext';
import { useRentals } from '../hooks/useRentals';
import { useUserProfile } from '../hooks/useUserProfile';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { RentalList } from '../components/rentals/RentalList';
import { FormField, SubmitButton } from '../components/ui/FormField';
import { PageLoader, ErrorState, EmptyState, Alert } from '../components/ui/Feedback';
import { StatCard } from '../components/ui/Stats';
import { categoryOf, DISTRICTS } from '../services/models';
import { PHASE_LABELS } from '../utils/rentalLogic';
import { formatMoney, initialsOf } from '../utils/format';
import { formatTimestamp } from '../utils/dates';
import { dataErrorMessage } from '../services/firestoreHelpers';

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'saved', label: 'Saved tools' },
  { value: 'rentals', label: 'Rental history' },
];

function FavoriteRow({ fav, onRemove, onSaveNote }) {
  const [note, setNote] = useState(fav.note || '');
  const [saving, setSaving] = useState(false);
  const dirty = note !== (fav.note || '');
  const c = categoryOf(fav.category);
  return (
    <li className="fav-row card">
      <img src={fav.image} alt="" width="72" height="48" className="fav-row__img" />
      <div className="fav-row__main">
        <Link to={`/tools/${fav.toolId}`} className="fav-row__title">
          {fav.name}
        </Link>
        <p className="muted small">
          {c.icon} {c.label} · 📍 {fav.district} · {formatMoney(fav.pricePerDay)}/day
        </p>
        <form
          className="fav-row__note"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            await onSaveNote(fav.toolId, note.trim());
            setSaving(false);
          }}
        >
          <label className="visually-hidden" htmlFor={`note-${fav.toolId}`}>
            Note for {fav.name}
          </label>
          <input id={`note-${fav.toolId}`} className="input input--sm" placeholder="Add a note, e.g. “for the fence in May”" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
          {dirty && <SubmitButton loading={saving} className="btn btn--secondary btn--sm">Save note</SubmitButton>}
        </form>
      </div>
      <button type="button" className="btn btn--ghost btn--sm btn--danger-text" onClick={() => onRemove(fav)}>
        Remove
      </button>
    </li>
  );
}

export default function ProfilePage() {
  useDocumentTitle('Profile');
  const { user, updateProfile } = useAuth();
  const { favorites, loading: favLoading, error: favError, removeFavorite, updateNote } = useFavorites();
  const { notify } = useToast();
  const { rentals, loading, error, reload, busyId, returnRental, cancel } = useRentals();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === searchParams.get('tab')) ? searchParams.get('tab') : 'overview';
  const phase = searchParams.get('phase') || '';

  const profile = useUserProfile();
  const [name, setName] = useState(user.displayName || '');
  const [districtDraft, setDistrict] = useState(null);
  // Until the user edits it, the field shows the value stored in Firestore (no duplicated state).
  const district = districtDraft ?? profile.data?.district ?? '';
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  const stats = useMemo(() => {
    const charged = rentals.filter((r) => r.status !== 'cancelled');
    return {
      count: charged.length,
      spent: charged.reduce((s, r) => s + r.total + (r.lateFee || 0), 0),
      open: rentals.filter((r) => ['active', 'overdue'].includes(r.phase)).length,
    };
  }, [rentals]);

  const visibleRentals = useMemo(() => (phase ? rentals.filter((r) => r.phase === phase) : rentals), [rentals, phase]);

  const setTab = (value) => setSearchParams(value === 'overview' ? {} : { tab: value });

  const saveProfile = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setProfileMsg({ type: 'error', text: 'Name must be at least 2 characters.' });
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ displayName: name.trim(), district });
      setProfileMsg({ type: 'success', text: 'Profile saved.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: dataErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container">
      <header className="profile-head card">
        <span className="avatar avatar--lg" aria-hidden="true">
          {initialsOf(user.displayName)}
        </span>
        <div>
          <h1 className="h2">{user.displayName}</h1>
          <p className="muted">
            {user.email} · member since {formatTimestamp(user.createdAt)}
          </p>
          <p className="muted small">Last login: {formatTimestamp(user.lastLoginAt)}</p>
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="Profile sections">
        {TABS.map((t) => (
          <button key={t.value} type="button" role="tab" aria-selected={tab === t.value} className={`tab${tab === t.value ? ' is-active' : ''}`} onClick={() => setTab(t.value)}>
            {t.label}
            {t.value === 'saved' && <span className="tab__count">{favorites.length}</span>}
            {t.value === 'rentals' && <span className="tab__count">{rentals.length}</span>}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="profile-grid">
          <section className="card">
            <h2 className="h4">Account</h2>
            <form onSubmit={saveProfile} className="form" noValidate>
              <FormField label="Display name" value={name} onChange={(e) => setName(e.target.value)} required />
              <FormField as="select" label="Home district" value={district} onChange={(e) => setDistrict(e.target.value)} hint="Helps you find tools nearby.">
                <option value="">Not set</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </FormField>
              <FormField label="Email" value={user.email} readOnly disabled />
              {profileMsg && <Alert type={profileMsg.type}>{profileMsg.text}</Alert>}
              <SubmitButton loading={saving}>Save profile</SubmitButton>
            </form>
          </section>
          <section>
            <h2 className="h4">Your activity</h2>
            <div className="stat-grid stat-grid--2">
              <StatCard label="Rentals" value={stats.count} icon="🧾" />
              <StatCard label="Total spent" value={formatMoney(stats.spent)} icon="💸" />
              <StatCard label="Tools out now" value={stats.open} icon="🧰" tone={stats.open ? 'accent' : 'default'} />
              <StatCard label="Saved tools" value={favorites.length} icon="♥" />
            </div>
            <p>
              <Link to="/dashboard">Open full dashboard →</Link>
            </p>
          </section>
        </div>
      )}

      {tab === 'saved' && (
        <section>
          {favLoading && <PageLoader label="Loading saved tools…" />}
          {favError && <ErrorState error={favError} />}
          {!favLoading && favorites.length === 0 && (
            <EmptyState icon="♡" title="No saved tools" action={<Link to="/tools" className="btn btn--secondary">Browse tools</Link>}>
              Tap the heart on any tool to keep it here.
            </EmptyState>
          )}
          <ul className="fav-list">
            {favorites.map((f) => (
              <FavoriteRow
                key={f.toolId}
                fav={f}
                onRemove={async (fav) => {
                  try {
                    await removeFavorite(fav.toolId);
                    notify(`Removed “${fav.name}”.`, 'info');
                  } catch (e) {
                    notify(e.message, 'error');
                  }
                }}
                onSaveNote={async (toolId, note) => {
                  try {
                    await updateNote(toolId, note);
                    notify('Note saved.');
                  } catch (e) {
                    notify(e.message, 'error');
                  }
                }}
              />
            ))}
          </ul>
        </section>
      )}

      {tab === 'rentals' && (
        <section>
          <div className="chip-filter" role="group" aria-label="Filter rentals">
            {['', ...Object.keys(PHASE_LABELS)].map((p) => (
              <button
                key={p || 'all'}
                type="button"
                className={`chip${phase === p ? ' is-active' : ''}`}
                aria-pressed={phase === p}
                onClick={() => setSearchParams(p ? { tab: 'rentals', phase: p } : { tab: 'rentals' })}
              >
                {p ? PHASE_LABELS[p] : 'All'}
              </button>
            ))}
          </div>
          {loading && !rentals.length && <PageLoader label="Loading rentals…" />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && visibleRentals.length === 0 && (
            <EmptyState icon="🧾" title={phase ? `No ${PHASE_LABELS[phase].toLowerCase()} rentals` : 'No rentals yet'} action={<Link to="/tools" className="btn btn--secondary">Find a tool</Link>} />
          )}
          {visibleRentals.length > 0 && <RentalList rentals={visibleRentals} busyId={busyId} onReturn={returnRental} onCancel={cancel} />}
        </section>
      )}
    </div>
  );
}
