// A simplified outline of mainland France, and the projection used to draw it.
// Points are [longitude, latitude], going round the coast and borders from Dunkirk.

export const MAP_W = 342;
export const MAP_H = 340;

export const FRANCE: [number, number][] = [
  [2.4, 51.05], [4.2, 50.3], [4.9, 49.8], [5.9, 49.5], [6.4, 49.45], [8.2, 48.97], [7.8, 48.5], [7.6, 47.6],
  [7.0, 47.45], [6.1, 46.6], [6.0, 46.2], [6.85, 45.85], [7.1, 45.3], [6.6, 45.0], [7.0, 44.2], [7.5, 43.8],
  [7.0, 43.55], [6.6, 43.15], [5.4, 43.2], [4.6, 43.4], [3.5, 43.3], [3.05, 42.9], [3.15, 42.45], [2.0, 42.4],
  [0.7, 42.8], [-0.5, 42.95], [-1.8, 43.35], [-1.45, 43.6], [-1.2, 44.6], [-1.25, 45.6], [-1.15, 46.2],
  [-2.1, 46.8], [-2.5, 47.3], [-3.0, 47.5], [-4.4, 47.8], [-4.75, 48.1], [-4.75, 48.55], [-4.0, 48.7],
  [-3.0, 48.8], [-2.0, 48.6], [-1.6, 48.65], [-1.6, 49.2], [-1.9, 49.7], [-1.2, 49.65], [-1.1, 49.35],
  [0.1, 49.4], [0.2, 49.7], [1.4, 50.1], [1.6, 50.6], [1.8, 50.95],
];

/** Longitude and latitude to map pixels. Close enough to equal-area at France's latitude. */
export function project(lon: number, lat: number): [number, number] {
  return [12 + ((lon + 5) / 13.4) * 318, 8 + ((51.2 - lat) / 9.0) * 314];
}

export const pointsAttr = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

export const FRANCE_POINTS = pointsAttr(FRANCE.map(([lon, lat]) => project(lon, lat)));
