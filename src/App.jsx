import { useCallback, useEffect, useState } from 'react';
import MapView from './components/MapView.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import Legend from './components/Legend.jsx';

const EMPTY = { type: 'FeatureCollection', features: [] };

export default function App() {
  // Query state drives the backend request. Changing any of these refetches.
  const [window, setWindow] = useState('day');
  const [minMag, setMinMag] = useState(2.5);
  const [layer, setLayer] = useState('points'); // 'points' | 'heatmap'

  // Server response.
  const [data, setData] = useState(EMPTY);
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState(null);

  const load = useCallback(async (signal) => {
    setStatus('loading');
    setError(null);
    try {
      const res = await fetch(
        `/api/earthquakes?window=${window}&minMag=${minMag}`,
        { signal }
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Request failed');
      setData({ type: 'FeatureCollection', features: body.features });
      setStats(body.stats);
      setStatus('ready');
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message);
      setStatus('error');
    }
  }, [window, minMag]);

  // Refetch whenever the query changes; abort in-flight requests on change.
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  // Auto-refresh every 60s to keep the live feed current.
  useEffect(() => {
    const id = setInterval(() => load(), 60_000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div className="app">
      <MapView data={data} layer={layer} />

      <header className="masthead">
        <div className="wordmark">
          <span className="wordmark__pulse" aria-hidden="true" />
          TerraRisk
        </div>
        <p className="masthead__sub">Live seismic risk, mapped</p>
      </header>

      <ControlPanel
        window={window}
        minMag={minMag}
        layer={layer}
        status={status}
        onWindow={setWindow}
        onMinMag={setMinMag}
        onLayer={setLayer}
        onRefresh={() => load()}
      />

      <StatsPanel stats={stats} status={status} error={error} />

      <Legend />
    </div>
  );
}
