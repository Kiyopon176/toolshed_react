import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { useRentals } from '../hooks/useRentals';
import { useUserProfile } from '../hooks/useUserProfile';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { RentalList } from '../components/rentals/RentalList';
import { FormField, SubmitButton } from '../components/ui/FormField';
import { PageLoader, ErrorState, EmptyState, Alert } from '../components/ui/Feedback';
import { StatCard } from '../components/ui/Stats';
import { categoryIcon, DISTRICTS } from '../services/models';
import { PHASES } from '../utils/rentalLogic';
import { formatMoney, initialsOf } from '../utils/format';
import { formatTimestamp } from '../utils/dates';
import { dataErrorMessage } from '../services/firestoreHelpers';

const TABS = ['overview', 'saved', 'rentals'];

function FavoriteRow({ fav, onRemove, onSaveNote }) {
  const { t, tEnum } = useI18n();
  const [note, setNote] = useState(fav.note || '');
  const [saving, setSaving] = useState(false);
  const dirty = note !== (fav.note || '');
  return (
    <li className="fav-row card">
      <img src={fav.image} alt="" width="72" height="48" className="fav-row__img" />
      <div className="fav-row__main">
        <Link to={`/tools/${fav.toolId}`} className="fav-row__title">
          {fav.name}
        </Link>
        <p className="muted small">
          {categoryIcon(fav.category)} {tEnum('category', fav.category)} · 📍 {fav.district} · {formatMoney(fav.pricePerDay)}
          {t('common.perDay')}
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
            {t('profile.noteLabel', { name: fav.name })}
          </label>
          <input
            id={`note-${fav.toolId}`}
            className="input input--sm"
            placeholder={t('profile.notePlaceholder')}
            value={note}
            maxLength={200}
            onChange={(e) => setNote(e.target.value)}
          />
          {dirty && (
            <SubmitButton loading={saving} className="btn btn--secondary btn--sm">
              {t('profile.saveNote')}
            </SubmitButton>
          )}
        </form>
      </div>
      <button type="button" className="btn btn--ghost btn--sm btn--danger-text" onClick={() => onRemove(fav)}>
        {t('common.remove')}
      </button>
    </li>
  );
}

export default function ProfilePage() {
  const { t, tEnum } = useI18n();
  useDocumentTitle(t('titles.profile'));
  const { user, updateProfile } = useAuth();
  const { favorites, loading: favLoading, error: favError, removeFavorite, updateNote } = useFavorites();
  const { notify } = useToast();
  const { rentals, loading, error, reload, busyId, returnRental, cancel } = useRentals();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'overview';
  const phase = PHASES.includes(searchParams.get('phase')) ? searchParams.get('phase') : '';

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
      setProfileMsg({ type: 'error', text: 'validation.nameShort' });
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ displayName: name.trim(), district });
      setProfileMsg({ type: 'success', text: 'profile.savedMsg' });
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
            {user.email} · {t('profile.memberSince', { date: formatTimestamp(user.createdAt) })}
          </p>
          <p className="muted small">{t('profile.lastLogin', { date: formatTimestamp(user.lastLoginAt) })}</p>
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label={t('profile.tabsAria')}>
        {TABS.map((value) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} className={`tab${tab === value ? ' is-active' : ''}`} onClick={() => setTab(value)}>
            {t(`profile.tabs.${value}`)}
            {value === 'saved' && <span className="tab__count">{favorites.length}</span>}
            {value === 'rentals' && <span className="tab__count">{rentals.length}</span>}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="profile-grid">
          <section className="card">
            <h2 className="h4">{t('profile.account')}</h2>
            <form onSubmit={saveProfile} className="form" noValidate>
              <FormField label={t('profile.displayName')} value={name} onChange={(e) => setName(e.target.value)} required />
              <FormField as="select" label={t('profile.homeDistrict')} value={district} onChange={(e) => setDistrict(e.target.value)} hint={t('profile.districtHint')}>
                <option value="">{t('profile.notSet')}</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </FormField>
              <FormField label={t('profile.email')} value={user.email} readOnly disabled />
              {profileMsg && <Alert type={profileMsg.type}>{profileMsg.text}</Alert>}
              <SubmitButton loading={saving}>{t('profile.save')}</SubmitButton>
            </form>
          </section>
          <section>
            <h2 className="h4">{t('profile.activity')}</h2>
            <div className="stat-grid stat-grid--2">
              <StatCard label={t('profile.rentals')} value={stats.count} icon="🧾" />
              <StatCard label={t('profile.totalSpent')} value={formatMoney(stats.spent)} icon="💸" />
              <StatCard label={t('profile.toolsOut')} value={stats.open} icon="🧰" tone={stats.open ? 'accent' : 'default'} />
              <StatCard label={t('profile.savedTools')} value={favorites.length} icon="♥" />
            </div>
            <p>
              <Link to="/dashboard">{t('profile.fullDashboard')}</Link>
            </p>
          </section>
        </div>
      )}

      {tab === 'saved' && (
        <section>
          {favLoading && <PageLoader label={t('profile.loadingSaved')} />}
          {favError && <ErrorState error={favError} />}
          {!favLoading && favorites.length === 0 && (
            <EmptyState
              icon="♡"
              title={t('profile.noSaved')}
              action={
                <Link to="/tools" className="btn btn--secondary">
                  {t('common.browseTools')}
                </Link>
              }
            >
              {t('profile.noSavedText')}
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
                    notify({ key: 'profile.removedToast', params: { name: fav.name } }, 'info');
                  } catch (e) {
                    notify(dataErrorMessage(e), 'error');
                  }
                }}
                onSaveNote={async (toolId, note) => {
                  try {
                    await updateNote(toolId, note);
                    notify('profile.noteSaved');
                  } catch (e) {
                    notify(dataErrorMessage(e), 'error');
                  }
                }}
              />
            ))}
          </ul>
        </section>
      )}

      {tab === 'rentals' && (
        <section>
          <div className="chip-filter" role="group" aria-label={t('profile.filterAria')}>
            {['', ...PHASES].map((p) => (
              <button
                key={p || 'all'}
                type="button"
                className={`chip${phase === p ? ' is-active' : ''}`}
                aria-pressed={phase === p}
                onClick={() => setSearchParams(p ? { tab: 'rentals', phase: p } : { tab: 'rentals' })}
              >
                {p ? tEnum('phase', p) : t('common.all')}
              </button>
            ))}
          </div>
          {loading && !rentals.length && <PageLoader label={t('profile.loadingRentals')} />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && visibleRentals.length === 0 && (
            <EmptyState
              icon="🧾"
              title={phase ? t('profile.noPhaseRentals', { phase: tEnum('phase', phase) }) : t('profile.noRentals')}
              action={
                <Link to="/tools" className="btn btn--secondary">
                  {t('common.findTool')}
                </Link>
              }
            />
          )}
          {visibleRentals.length > 0 && <RentalList rentals={visibleRentals} busyId={busyId} onReturn={returnRental} onCancel={cancel} />}
        </section>
      )}
    </div>
  );
}
