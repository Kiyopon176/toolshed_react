import { useI18n } from '../../i18n/I18nContext';
import { HANDSHAKE_STEPS, handshakeIndex } from '../../utils/rentalLogic';

/** Progress of the double handshake: request → approved → handed over → received → returned → accepted. */
export function HandshakeSteps({ rental }) {
  const { t } = useI18n();
  const current = handshakeIndex(rental);
  if (current < 0) return null; // rejected / cancelled — the badge says it all
  return (
    <ol className="handshake" aria-label={t('rentals.progressAria')}>
      {HANDSHAKE_STEPS.map((step, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li key={step} className={`handshake__step is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="handshake__dot" aria-hidden="true">
              {state === 'done' ? '✓' : i + 1}
            </span>
            <span className="handshake__label">{t(`rentals.steps.${step}`)}</span>
          </li>
        );
      })}
    </ol>
  );
}
