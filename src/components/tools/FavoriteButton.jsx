import { useState } from 'react';
import { useFavorites } from '../../context/FavoritesContext';
import { useToast } from '../../context/ToastContext';

export function FavoriteButton({ tool, withLabel = false }) {
  const { isFavorite, toggleFavorite, isGuest } = useFavorites();
  const { notify } = useToast();
  const [busy, setBusy] = useState(false);
  const active = isFavorite(tool.id);

  const onClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    try {
      const added = await toggleFavorite(tool);
      notify(
        added
          ? `Saved “${tool.name}”${isGuest ? ' on this device — sign in to keep it.' : '.'}`
          : `Removed “${tool.name}” from saved tools.`,
        added ? 'success' : 'info',
      );
    } catch (err) {
      notify(err.message, 'error');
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
      aria-label={active ? `Remove ${tool.name} from saved tools` : `Save ${tool.name}`}
    >
      <span aria-hidden="true">{active ? '♥' : '♡'}</span>
      {withLabel && <span>{active ? 'Saved' : 'Save'}</span>}
    </button>
  );
}
