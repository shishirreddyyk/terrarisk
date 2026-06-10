import { bandForMagnitude } from '../lib/risk.js';

function Stat({ label, value, accent }) {
  return (
    <div className="stat">
      <div className="stat__value" style={accent ? { color: accent } : undefined}>
        {value}
      </div>
      <div className="stat__label">{label}</div>
    </div>
  );
}

export default function StatsPanel({ stats, status, error }) {
  if (status === 'error') {
    return (
      <section className="panel panel--stats panel--error" aria-live="polite">
        <p>{error || 'Could not load seismic data.'}</p>
        <p className="panel--error__hint">It will retry on the next refresh.</p>
      </section>
    );
  }

  const strongest = stats?.strongest;
  const band = strongest ? bandForMagnitude(strongest.mag) : null;

  return (
    <section className="panel panel--stats" aria-label="Summary statistics">
      <div className="stat-grid">
        <Stat label="Events" value={stats ? stats.count : '—'} />
        <Stat
          label="Max magnitude"
          value={stats ? `M ${stats.maxMag}` : '—'}
          accent={band?.color}
        />
        <Stat label="Avg depth" value={stats ? `${stats.avgDepth} km` : '—'} />
      </div>

      {strongest && (
        <div className="strongest">
          <div className="strongest__tag">Strongest event</div>
          <div className="strongest__place">{strongest.place}</div>
        </div>
      )}
    </section>
  );
}
