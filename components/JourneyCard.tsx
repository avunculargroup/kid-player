"use client";

import type { JourneyView } from "@/lib/journey";
import { FranceMap } from "./FranceMap";

/** The home screen's way into the map: where Teo is going and how far it is. */
export function JourneyCard({ view, onOpen }: { view: JourneyView; onOpen: () => void }) {
  const { next } = view;
  const km = view.leftKm.toLocaleString("fr-FR");
  return (
    <button
      className="journey-card"
      onClick={onOpen}
      aria-label={next ? `Mon voyage en France. Encore ${km} kilomètres jusqu'à ${next.name}` : "Mon voyage en France"}
    >
      <FranceMap view={view} mini />
      <span className="journey-text">
        <span className="journey-title">Mon voyage</span>
        {next ? (
          <span className="journey-left">
            Encore <b>{km} km</b> jusqu&apos;à {next.name}
          </span>
        ) : (
          <span className="journey-left">Le tour de France est fini !</span>
        )}
        <span className="bar journey-bar">
          <span className="bar-fill" style={{ width: `${view.legFrac * 100}%` }} />
        </span>
      </span>
    </button>
  );
}
