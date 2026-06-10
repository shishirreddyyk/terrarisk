// Single source of truth for how seismic magnitude maps to risk bands, colors,
// and labels. The map color ramp, the legend, and the stats panel all read from
// here so the visual language stays consistent across the app.

export const RISK_BANDS = [
  { id: 'minor', label: 'Minor', range: '< 2.5', min: 0, color: '#3FB6A8' },
  { id: 'light', label: 'Light', range: '2.5 – 4.5', min: 2.5, color: '#7FC241' },
  { id: 'moderate', label: 'Moderate', range: '4.5 – 6.0', min: 4.5, color: '#F2C14E' },
  { id: 'strong', label: 'Strong', range: '6.0 – 7.0', min: 6.0, color: '#EF8E3B' },
  { id: 'major', label: 'Major', range: '7.0+', min: 7.0, color: '#E5484D' },
];

// MapLibre data-driven "interpolate" stops for circle color, derived from the
// bands above so there is exactly one place to change the palette.
export function magnitudeColorStops() {
  return RISK_BANDS.flatMap((band) => [band.min, band.color]);
}

export function bandForMagnitude(mag) {
  let match = RISK_BANDS[0];
  for (const band of RISK_BANDS) {
    if (mag >= band.min) match = band;
  }
  return match;
}
