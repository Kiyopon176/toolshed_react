import { memo } from 'react';
import { Link } from 'react-router-dom';
import { FavoriteButton } from './FavoriteButton';
import { useI18n } from '../../i18n/I18nContext';
import { categoryIcon } from '../../services/models';
import { formatMoney } from '../../utils/format';

function ToolCardBase({ tool }) {
  const { t, tEnum } = useI18n();
  return (
    <article className="card tool-card">
      <Link to={`/tools/${tool.id}`} className="tool-card__link" aria-label={t('tools.cardAria', { name: tool.name, price: formatMoney(tool.pricePerDay) })}>
        <div className="tool-card__media">
          <img src={tool.image} alt="" loading="lazy" width="320" height="200" />
          <span className="chip chip--overlay">
            {categoryIcon(tool.category)} {tEnum('category', tool.category)}
          </span>
        </div>
        <div className="tool-card__body">
          <h3 className="tool-card__title">{tool.name}</h3>
          <p className="tool-card__meta">
            📍 {tool.district} · {tEnum('condition', tool.condition)}
            {tool.deliveryAvailable && ' · 🚚'}
          </p>
          <div className="tool-card__footer">
            <span className="price">
              {formatMoney(tool.pricePerDay)}
              <small>{t('common.perDay')}</small>
            </span>
            {tool.reviewsCount ? (
              <span className="rating" aria-label={t('tools.ratedAria', { rating: tool.rating })}>
                ★ {tool.rating.toFixed(1)}
              </span>
            ) : (
              <span className="badge badge--accent">{t('tools.newListing')}</span>
            )}
          </div>
        </div>
      </Link>
      <div className="tool-card__fav">
        <FavoriteButton tool={tool} />
      </div>
    </article>
  );
}

export const ToolCard = memo(ToolCardBase);

export function ToolGrid({ tools }) {
  return (
    <div className="tool-grid">
      {tools.map((tool) => (
        <ToolCard key={tool.id} tool={tool} />
      ))}
    </div>
  );
}
