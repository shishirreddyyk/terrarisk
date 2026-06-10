# TerraRisk — Live Seismic Risk Map

A real-time geospatial risk visualization platform. It streams live earthquake
data from the USGS feed, classifies each event into a risk band, and renders it
on an interactive MapLibre GL map with vector-tile basemaps, magnitude-driven
symbology, a density heatmap, and server-side filtering.

Built to demonstrate full-stack geospatial work end to end: a React front end,
a Node back end that fetches, filters, and caches a live external feed, and a
shared risk model that keeps the map, legend, and stats panel consistent.

![TerraRisk](docs/preview.png)

## What it does

- **Live data** — pulls the USGS GeoJSON earthquake feed (1h / 24h / 7d / 30d)
  and auto-refreshes every 60 seconds.
- **Vector-tile map** — MapLibre GL renders a token-less CARTO dark vector
  basemap; pan and zoom stay crisp at any scale.
- **Data-driven symbology** — circle radius and color interpolate by magnitude
  through a five-band risk ramp (Minor → Major).
- **Heatmap mode** — toggle to a magnitude-weighted density surface.
- **Server-side filtering** — the magnitude floor and time window are applied in
  the API, not the browser, so the client only receives what it renders.
- **Click to inspect** — popups show magnitude, risk band, depth, and recency.
- **Live stats** — event count, max magnitude, average depth, and the strongest
  event, computed server-side.

## Architecture

```
Browser (React + MapLibre GL)
    │  GET /api/earthquakes?window=day&minMag=2.5
    ▼
API handler  (api/earthquakes.js)
    │  - fetch USGS feed (cached 60s)
    │  - filter by magnitude + window
    │  - classify risk, compute stats
    ▼
USGS GeoJSON feed
```

The same handler in `api/earthquakes.js` runs as a Vercel serverless function in
production and is mounted on an Express server (`server/index.js`) for local
development and self-hosting — one code path, two environments.

## Tech

React 18, Vite, MapLibre GL JS, Node, Express. Live data: USGS Earthquake
Hazards Program GeoJSON feeds. Basemap: CARTO dark-matter vector tiles.

## Run locally

Requires Node 18+.

```bash
npm install
npm run dev
```

This starts the API on `http://localhost:8787` and the Vite dev server on
`http://localhost:5173` (which proxies `/api` to the API). Open the Vite URL.

Production build, served by the Express server:

```bash
npm run build
npm start          # serves dist/ + /api on http://localhost:8787
```

## Deploy (Vercel)

Push to GitHub and import the repo into Vercel. No configuration needed:
`vercel.json` builds the Vite client and serves `api/earthquakes.js` as a
serverless function automatically.

## Data attribution

Earthquake data courtesy of the U.S. Geological Survey. Basemap © CARTO,
© OpenStreetMap contributors.

## Project layout

```
api/earthquakes.js        Data API: fetch, filter, cache, classify, aggregate
server/index.js           Express dev/self-host server (reuses the handler)
src/App.jsx               State, data fetching, layout
src/components/MapView    MapLibre map, layers, popups
src/components/*          Controls, stats, legend
src/lib/risk.js           Shared risk bands + color ramp
```
