import { useState } from 'react';
import { useFavorites } from '../../context/FavoritesContext';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import { dataErrorMessage } from '../../services/firestoreHelpers';

export function FavoriteButton({ tool, withLabel = false }) {
  const { isFavorite, toggleFavorite, isGuest } = useFavorites();
  const { notify } = useToast();
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const active = isFavorite(tool.id);

  const onClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    try {
      const added = await toggleFavorite(tool);
      const key = added ? (isGuest ? 'favorite.addedGuestToast' : 'favorite.addedToast') : 'favorite.removedToast';
      notify({ key, params: { name: tool.name } }, added ? 'success' : 'info');
    } catch (err) {
      notify(dataErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className={`fav-btn${active ? ' is-active' : ''}${withLabel ? ' fav-btn--label' : ''}`}
      onClick={onClick}
      disabled={busy}
      aria-pressed={active}
      aria-label={t(active ? 'favorite.removeAria' : 'favorite.saveAria', { name: tool.name })}
    >
      <span aria-hidden="true">{active ? '♥' : '♡'}</span>
      {withLabel && <span>{active ? t('favorite.saved') : t('favorite.save')}</span>}
    </button>
  );
}
