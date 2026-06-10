import { RISK_BANDS } from '../lib/risk.js';

export default function Legend() {
  return (
    <section className="panel panel--legend" aria-label="Magnitude legend">
      <div className="legend__title">Magnitude</div>
      <ul className="legend__list">
        {RISK_BANDS.map((band) => (
          <li key={band.id} className="legend__item">
            <span className="legend__dot" style={{ background: band.color }} />
            <span className="legend__label">{band.label}</span>
            <span className="legend__range">{band.range}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
