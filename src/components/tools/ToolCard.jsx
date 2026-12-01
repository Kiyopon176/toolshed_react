import { memo } from 'react';
import { Link } from 'react-router-dom';
import { FavoriteButton } from './FavoriteButton';
import { categoryOf, labelOf, CONDITIONS } from '../../services/models';
import { formatMoney } from '../../utils/format';

function ToolCardBase({ tool }) {
  const category = categoryOf(tool.category);
  return (
    <article className="card tool-card">
      <Link to={`/tools/${tool.id}`} className="tool-card__link" aria-label={`${tool.name}, ${formatMoney(tool.pricePerDay)} per day`}>
        <div className="tool-card__media">
          <img src={tool.image} alt="" loading="lazy" width="320" height="200" />
          <span className="chip chip--overlay">
            {category.icon} {category.label}
          </span>
        </div>
        <div className="tool-card__body">
          <h3 className="tool-card__title">{tool.name}</h3>
          <p className="tool-card__meta">
            📍 {tool.district} · {labelOf(CONDITIONS, tool.condition)}
            {tool.deliveryAvailable && ' · 🚚'}
          </p>
          <div className="tool-card__footer">
            <span className="price">
              {formatMoney(tool.pricePerDay)}
              <small>/day</small>
            </span>
            <span className="rating" aria-label={`Rated ${tool.rating} out of 5`}>
              ★ {tool.rating.toFixed(1)}
            </span>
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
      {tools.map((t) => (
        <ToolCard key={t.id} tool={t} />
      ))}
    </div>
  );
}
