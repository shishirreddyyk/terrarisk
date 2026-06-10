import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { magnitudeColorStops, bandForMagnitude } from '../lib/risk.js';

// Free, token-less vector-tile basemap from CARTO. MapLibre renders the vector
// tiles client-side, which is why pan/zoom stays crisp at every scale.
const BASEMAP_STYLE =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

const SOURCE_ID = 'quakes';

function formatWhen(ms) {
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function MapView({ data, layer }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const loadedRef = useRef(false);

  // Create the map once.
  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: BASEMAP_STYLE,
      center: [-40, 25],
      zoom: 1.6,
      attributionControl: true,
    });
    mapRef.current = map;

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    map.on('load', () => {
      map.addSource(SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      // Heatmap layer: density of activity, weighted by magnitude.
      map.addLayer({
        id: 'quakes-heat',
        type: 'heatmap',
        source: SOURCE_ID,
        paint: {
          'heatmap-weight': ['interpolate', ['linear'], ['get', 'mag'], 0, 0, 8, 1],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 9, 3],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 12, 9, 40],
          'heatmap-opacity': 0.85,
          'heatmap-color': [
            'interpolate', ['linear'], ['heatmap-density'],
            0, 'rgba(11,15,20,0)',
            0.2, '#3FB6A8',
            0.4, '#7FC241',
            0.6, '#F2C14E',
            0.8, '#EF8E3B',
            1, '#E5484D',
          ],
        },
      });

      // Point layer: one circle per event, sized and colored by magnitude.
      map.addLayer({
        id: 'quakes-points',
        type: 'circle',
        source: SOURCE_ID,
        paint: {
          'circle-radius': [
            'interpolate', ['linear'], ['get', 'mag'],
            2, 3,
            5, 9,
            7, 18,
            9, 30,
          ],
          'circle-color': [
            'interpolate', ['linear'], ['get', 'mag'],
            ...magnitudeColorStops(),
          ],
          'circle-opacity': 0.78,
          'circle-stroke-width': 1,
          'circle-stroke-color': 'rgba(255,255,255,0.55)',
        },
      });

      loadedRef.current = true;
      // Push any data that arrived before the style finished loading.
      const src = map.getSource(SOURCE_ID);
      if (src && map.__pending) src.setData(map.__pending);

      // Click a point to inspect the event.
      map.on('click', 'quakes-points', (e) => {
        const f = e.features[0];
        const p = f.properties;
        const band = bandForMagnitude(p.mag);
        new maplibregl.Popup({ closeButton: true, maxWidth: '260px' })
          .setLngLat(f.geometry.coordinates)
          .setHTML(
            `<div class="popup">
               <div class="popup__mag" style="color:${band.color}">M ${Number(p.mag).toFixed(1)}</div>
               <div class="popup__place">${p.place}</div>
               <dl class="popup__meta">
                 <div><dt>Risk</dt><dd>${band.label}</dd></div>
                 <div><dt>Depth</dt><dd>${Number(p.depth).toFixed(0)} km</dd></div>
                 <div><dt>When</dt><dd>${formatWhen(Number(p.time))}</dd></div>
               </dl>
             </div>`
          )
          .addTo(map);
      });

      map.on('mouseenter', 'quakes-points', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'quakes-points', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    return () => map.remove();
  }, []);

  // Push new data into the source whenever it changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (loadedRef.current && map.getSource(SOURCE_ID)) {
      map.getSource(SOURCE_ID).setData(data);
    } else {
      // Stash until the style 'load' event fires.
      map.__pending = data;
    }
  }, [data]);

  // Toggle visibility between point and heatmap layers.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const show = (id, visible) =>
      map.getLayer(id) &&
      map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
    show('quakes-points', layer === 'points');
    show('quakes-heat', layer === 'heatmap');
  }, [layer]);

  return <div ref={containerRef} className="map" />;
}
