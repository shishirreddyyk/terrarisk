// Data API for TerraRisk.
//
// This single handler works in two environments without modification:
//   - As a Vercel serverless function (api/earthquakes.js exports it as default)
//   - Mounted on the local Express dev server (server/index.js)
//
// It fetches a live USGS GeoJSON feed, applies server-side filtering by
// magnitude and time window, attaches a derived risk classification to each
// event, computes summary statistics, and caches upstream responses so we do
// not hammer USGS on every client interaction.

const USGS_BASE = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary';

// Valid time windows map directly to USGS feed file names.
const WINDOWS = {
  hour: 'all_hour',
  day: 'all_day',
  week: 'all_week',
  month: 'all_month',
};

// In-memory cache keyed by time window. Earthquake feeds update about once a
// minute, so a short TTL keeps data fresh while absorbing rapid UI changes
// (e.g. dragging the magnitude slider).
const CACHE_TTL_MS = 60 * 1000;
const cache = new Map(); // window -> { fetchedAt, payload }

// Classify an event into a risk band. These thresholds follow the common
// USGS magnitude descriptors and drive the legend and map color ramp.
function classifyRisk(mag) {
  if (mag == null) return 'unknown';
  if (mag < 2.5) return 'minor';
  if (mag < 4.5) return 'light';
  if (mag < 6.0) return 'moderate';
  if (mag < 7.0) return 'strong';
  return 'major';
}

async function fetchFeed(windowKey) {
  const cached = cache.get(windowKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.payload;
  }

  const url = `${USGS_BASE}/${WINDOWS[windowKey]}.geojson`;
  const upstream = await fetch(url);
  if (!upstream.ok) {
    throw new Error(`USGS feed responded ${upstream.status}`);
  }
  const payload = await upstream.json();
  cache.set(windowKey, { fetchedAt: Date.now(), payload });
  return payload;
}

// Reduce the raw feed to the fields the client needs, enrich each event with a
// risk band, and compute aggregate stats for the dashboard panel.
function transform(feed, minMag) {
  const features = [];
  let maxMag = 0;
  let strongest = null;
  let depthSum = 0;

  for (const f of feed.features) {
    const mag = f.properties.mag;
    if (mag == null || mag < minMag) continue;

    const [lng, lat, depth] = f.geometry.coordinates;
    const risk = classifyRisk(mag);

    const feature = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: {
        id: f.id,
        mag,
        place: f.properties.place || 'Unknown location',
        time: f.properties.time,
        depth,
        risk,
        url: f.properties.url,
      },
    };
    features.push(feature);

    depthSum += depth || 0;
    if (mag > maxMag) {
      maxMag = mag;
      strongest = feature.properties;
    }
  }

  const stats = {
    count: features.length,
    maxMag: features.length ? Number(maxMag.toFixed(1)) : 0,
    avgDepth: features.length ? Number((depthSum / features.length).toFixed(1)) : 0,
    strongest,
    generatedAt: feed.metadata?.generated ?? Date.now(),
  };

  return { type: 'FeatureCollection', features, stats };
}

export default async function handler(req, res) {
  try {
    const windowKey = WINDOWS[req.query.window] ? req.query.window : 'day';
    const minMag = Number.isFinite(Number(req.query.minMag))
      ? Number(req.query.minMag)
      : 0;

    const feed = await fetchFeed(windowKey);
    const result = transform(feed, minMag);

    res.status(200).json({
      window: windowKey,
      minMag,
      ...result,
    });
  } catch (err) {
    res.status(502).json({
      error: 'Could not load seismic data right now. Try again in a moment.',
      detail: String(err.message || err),
    });
  }
}
