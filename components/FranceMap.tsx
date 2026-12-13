"use client";

import { useEffect, useState } from "react";
import { FRANCE_POINTS, MAP_H, MAP_W, pointsAttr, project } from "@/lib/france";
import { roadProgress, type JourneyView } from "@/lib/journey";
import { tintOf } from "./Cover";

interface Geometry {
  points: string;
  total: number;
  done: number;
  marker: [number, number];
}

function geometry(v: JourneyView): Geometry {
  const { towns, doneSegments } = roadProgress(v);
  const pts = [...towns, towns[0]].map((t) => project(t.lon, t.lat));
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  const whole = Math.min(Math.floor(doneSegments), seg.length);
  const frac = doneSegments - whole;
  const done = seg.slice(0, whole).reduce((a, b) => a + b, 0) + (seg[whole] ?? 0) * frac;
  const a = pts[whole] ?? pts[0];
  const b = pts[whole + 1] ?? a;
  return { points: pointsAttr(pts), total, done, marker: [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac] };
}

/** Where the marker was drawn last, so the next visit can drive it from there. */
let lastDrawn: Geometry | undefined;

/**
 * The map of France: coast, dotted road, the road travelled in orange, towns and Teo's marker.
 * The big map moves the marker from where he last saw it; the mini map on the home card is still.
 */
export function FranceMap({ view, mini = false }: { view: JourneyView; mini?: boolean }) {
  const now = geometry(view);
  const [g, setG] = useState<Geometry>(() => (mini ? now : (lastDrawn ?? now)));

  useEffect(() => {
    if (mini) return;
    const id = requestAnimationFrame(() => setG(now));
    lastDrawn = now;
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mini, now.done, now.points]);

  const shown = mini ? now : g;

  if (mini) {
    return (
      <svg className="mini-map" aria-hidden="true" viewBox={`0 0 ${MAP_W} ${MAP_H}`}>
        <polygon points={FRANCE_POINTS} className="map-land-mini" />
        <polyline points={shown.points} className="map-road-mini" />
        <polyline points={shown.points} className="map-done-mini" style={{ strokeDasharray: `${shown.done} ${shown.total + 10}` }} />
        <circle cx={shown.marker[0]} cy={shown.marker[1]} r="26" className="map-marker-mini" />
      </svg>
    );
  }

  const where = view.next ? `Teo est entre ${view.prev.name} et ${view.next.name}.` : "Teo a fait le tour de la France.";
  return (
    <div className="map" role="img" aria-label={`Carte de France. ${where}`}>
      <svg aria-hidden="true" viewBox={`0 0 ${MAP_W} ${MAP_H}`} width={MAP_W} height={MAP_H}>
        <polygon points={FRANCE_POINTS} className="map-land" />
        <polyline points={shown.points} className="map-road" />
        <polyline points={shown.points} className="map-done" style={{ strokeDasharray: `${shown.done} ${shown.total + 10}` }} />
      </svg>
      {view.towns.map(({ town, state }) => {
        const [x, y] = project(town.lon, town.lat);
        return (
          <div key={town.id} className={`map-town is-${state}`} style={{ left: x, top: y }}>
            <span className="map-dot" style={state === "open" ? { background: `var(--cover-tint-${tintOf(town.show)})` } : undefined} />
            <span className={`map-label at-${town.label}`}>{town.name}</span>
          </div>
        );
      })}
      <div className="map-marker" style={{ left: shown.marker[0], top: shown.marker[1] }}>
        <span className="map-marker-ring" />
        <svg viewBox="0 0 32 32" width="32" height="32">
          <circle cx="16" cy="16" r="14" className="face" />
          <circle cx="11.5" cy="14" r="2" className="eye" />
          <circle cx="20.5" cy="14" r="2" className="eye" />
          <path d="M10.5 19.5q5.5 4.5 11 0" className="smile" />
        </svg>
      </div>
    </div>
  );
}
