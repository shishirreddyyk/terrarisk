const WINDOWS = [
  { id: 'hour', label: '1h' },
  { id: 'day', label: '24h' },
  { id: 'week', label: '7d' },
  { id: 'month', label: '30d' },
];

export default function ControlPanel({
  window,
  minMag,
  layer,
  status,
  onWindow,
  onMinMag,
  onLayer,
  onRefresh,
}) {
  return (
    <section className="panel panel--controls" aria-label="Map controls">
      <div className="field">
        <label className="field__label">Time window</label>
        <div className="segmented" role="group">
          {WINDOWS.map((w) => (
            <button
              key={w.id}
              className={`segmented__btn ${window === w.id ? 'is-active' : ''}`}
              onClick={() => onWindow(w.id)}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="minmag">
          Minimum magnitude
          <span className="field__value">M {minMag.toFixed(1)}</span>
        </label>
        <input
          id="minmag"
          type="range"
          min="0"
          max="7"
          step="0.5"
          value={minMag}
          onChange={(e) => onMinMag(Number(e.target.value))}
        />
      </div>

      <div className="field">
        <label className="field__label">Display</label>
        <div className="segmented" role="group">
          <button
            className={`segmented__btn ${layer === 'points' ? 'is-active' : ''}`}
            onClick={() => onLayer('points')}
          >
            Points
          </button>
          <button
            className={`segmented__btn ${layer === 'heatmap' ? 'is-active' : ''}`}
            onClick={() => onLayer('heatmap')}
          >
            Heatmap
          </button>
        </div>
      </div>

      <button className="refresh" onClick={onRefresh} disabled={status === 'loading'}>
        {status === 'loading' ? 'Updating…' : 'Refresh now'}
      </button>
    </section>
  );
}
