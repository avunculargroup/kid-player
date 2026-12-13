"use client";

import type { CatalogueItem } from "@/lib/catalogue";
import type { Town } from "@/lib/journey";
import { Cover } from "./Cover";

const fr = (n: number) => Math.round(n).toLocaleString("fr-FR");

/** Teo has reached a town: its name, the show it unlocked, and the numbers of the trip. */
export function Arrival({
  town,
  item,
  from,
  legKm,
  openCount,
  townCount,
  totalKm,
  onListen,
  onMap,
}: {
  town: Town;
  item: CatalogueItem;
  from: Town;
  legKm: number;
  openCount: number;
  townCount: number;
  totalKm: number;
  onListen: () => void;
  onMap: () => void;
}) {
  return (
    <div className="arrival" role="dialog" aria-modal="true" aria-label={`Tu es arrivé à ${town.name}`}>
      <div className="arrival-kicker rise">Tu es arrivé à</div>
      <div className="arrival-town pop">{town.name} !</div>
      <div className="arrival-cover pop">
        <Cover item={item} badge={false} />
        <span className="arrival-tag">Nouvelle histoire</span>
      </div>
      <div className="arrival-stats rise">
        <div>
          <b>{fr(legKm)}</b>
          <span>km depuis {from.name}</span>
        </div>
        <div>
          <b>
            {openCount} / {townCount}
          </b>
          <span>villes</span>
        </div>
        <div>
          <b>{fr(totalKm)}</b>
          <span>km en tout</span>
        </div>
      </div>
      <div className="arrival-actions rise">
        <button className="listen-btn" onClick={onListen}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
            <path d="M8 4.8v14.4a1 1 0 0 0 1.5.86l11.2-7.2a1 1 0 0 0 0-1.72L9.5 3.94A1 1 0 0 0 8 4.8z" />
          </svg>
          Écouter maintenant
        </button>
        <button className="ghost-btn" onClick={onMap}>
          Voir la carte
        </button>
      </div>
    </div>
  );
}
