"use client";

import { findItem } from "@/lib/catalogue";
import type { JourneyView } from "@/lib/journey";
import { Cover } from "./Cover";
import { FranceMap } from "./FranceMap";

const fr = (n: number) => Math.round(n).toLocaleString("fr-FR");

export function MapScreen({
  view,
  onHome,
  onListen,
  onOpenShow,
  demo,
}: {
  view: JourneyView;
  onHome: () => void;
  /** Écouter en français: plays the French show he played last. */
  onListen: () => void;
  onOpenShow: (id: string) => void;
  /** Parents only (?journeyDemo=1): pretend 10 minutes of French were heard. */
  demo?: () => void;
}) {
  const { next, prev } = view;
  return (
    <section className="map-screen">
      <header className="map-top">
        <button className="home-btn" onClick={onHome} aria-label="Retour aux images">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 11 12 4l8.5 7" />
            <path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5" />
          </svg>
        </button>
        <div className="map-total">
          <strong>{fr(view.km)} km</strong>
          <span>parcourus sur {fr(view.loopKm)} km</span>
        </div>
      </header>

      <FranceMap view={view} />

      <div className="map-next">
        {next ? (
          <>
            <div className="map-next-head">
              <span>
                Prochaine ville : <b>{next.name}</b>
              </span>
              <strong>{fr(view.leftKm)} km</strong>
            </div>
            <div className="bar bar-thick map-leg">
              <div className="bar-fill" style={{ width: `${view.legFrac * 100}%` }} />
            </div>
            <p>
              {prev.name} → {next.name} : {fr(view.legKm)} km. Encore environ {view.leftMin} minute{view.leftMin > 1 ? "s" : ""}{" "}
              d&apos;histoire en français.
            </p>
          </>
        ) : (
          <div className="map-next-head">
            <span>
              <b>Tu as fait le tour de la France !</b>
            </span>
          </div>
        )}
      </div>

      <button className="listen-btn" onClick={onListen}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
          <path d="M8 4.8v14.4a1 1 0 0 0 1.5.86l11.2-7.2a1 1 0 0 0 0-1.72L9.5 3.94A1 1 0 0 0 8 4.8z" />
        </svg>
        Écouter en français
      </button>
      {demo && (
        <button className="demo-btn" onClick={demo}>
          Démo parent : +10 minutes
        </button>
      )}

      <section className="towns" aria-label="Mes villes">
        <h2 className="shelf-heading">
          Mes villes : {view.openCount} sur {view.towns.length}
        </h2>
        <div className="towns-row">
          {view.towns.map(({ town, state, away }) => {
            const item = findItem(town.show);
            const open = state === "open" && item;
            return (
              <div key={town.id} className={`town is-${state}`}>
                {open ? (
                  <button className="town-tile" onClick={() => onOpenShow(item.id)} aria-label={`${town.name} : écouter ${item.title}`}>
                    <Cover item={item} size="small" badge={false} />
                  </button>
                ) : (
                  <div className="town-tile town-locked" aria-hidden="true">
                    ?
                  </div>
                )}
                <span className="town-name">{town.name}</span>
                <span className="town-away">{open ? "ouverte" : `${fr(away)} km`}</span>
              </div>
            );
          })}
        </div>
      </section>
    </section>
  );
}
