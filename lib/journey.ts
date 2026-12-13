// The French map adventure: minutes of French move Teo along a road round France.
// Each town holds one French show, which unlocks when he arrives.
// Pure functions over the saved state, so they can be tested without a browser.
// Plan: "French map adventure: implementation plan".

import { findItem } from "./catalogue.ts";
import type { Saved } from "./store.ts";

export const KM_PER_MIN = 10;
/** Seconds of French for 1 km. */
export const S_PER_KM = 60 / KM_PER_MIN;
/** How many towns are open on day one, counted from Paris. */
export const START_TOWNS = 4;

export type LabelSide = "left" | "right" | "below" | "above";

export interface Town {
  id: string;
  name: string;
  lon: number;
  lat: number;
  /** Road km from the town before it on the loop (Paris: from Lille, closing the loop). */
  km: number;
  /** The French show this town holds. */
  show: string;
  /** Where its name sits beside its dot on the map, so names don't overlap. */
  label: LabelSide;
}

/** One loop round France, starting and ending in Paris. Distances are close to real road km. */
export const ROUTE: Town[] = [
  { id: "paris", name: "Paris", lon: 2.35, lat: 48.86, km: 225, show: "oli", label: "below" },
  { id: "rouen", name: "Rouen", lon: 1.1, lat: 49.44, km: 135, show: "contes", label: "left" },
  { id: "msm", name: "Mont-Saint-Michel", lon: -1.51, lat: 48.64, km: 250, show: "odyssees", label: "below" },
  { id: "nantes", name: "Nantes", lon: -1.55, lat: 47.22, km: 180, show: "bateaux", label: "right" },
  { id: "larochelle", name: "La Rochelle", lon: -1.15, lat: 46.16, km: 140, show: "iletait1", label: "right" },
  { id: "bordeaux", name: "Bordeaux", lon: -0.58, lat: 44.84, km: 185, show: "encore", label: "right" },
  { id: "toulouse", name: "Toulouse", lon: 1.44, lat: 43.6, km: 245, show: "octave", label: "left" },
  { id: "carcassonne", name: "Carcassonne", lon: 2.35, lat: 43.21, km: 95, show: "conte", label: "below" },
  { id: "montpellier", name: "Montpellier", lon: 3.88, lat: 43.61, km: 150, show: "iletait", label: "above" },
  { id: "marseille", name: "Marseille", lon: 5.37, lat: 43.3, km: 170, show: "bestioles", label: "below" },
  { id: "nice", name: "Nice", lon: 7.26, lat: 43.7, km: 200, show: "ptites", label: "left" },
  { id: "grenoble", name: "Grenoble", lon: 5.72, lat: 45.19, km: 330, show: "tresor", label: "below" },
  { id: "annecy", name: "Annecy", lon: 6.13, lat: 45.9, km: 105, show: "fondacci", label: "right" },
  { id: "lyon", name: "Lyon", lon: 4.84, lat: 45.76, km: 140, show: "pommedapi", label: "left" },
  { id: "dijon", name: "Dijon", lon: 5.04, lat: 47.32, km: 195, show: "perrault", label: "right" },
  { id: "strasbourg", name: "Strasbourg", lon: 7.75, lat: 48.58, km: 330, show: "zinstrus", label: "left" },
  { id: "reims", name: "Reims", lon: 4.03, lat: 49.26, km: 350, show: "fontaine", label: "right" },
  { id: "lille", name: "Lille", lon: 3.06, lat: 50.63, km: 200, show: "oreilles", label: "right" },
];

export interface Journey {
  /** Where Teo is along the road, in seconds of French (1 km = S_PER_KM). Includes the start-up head start. */
  frenchS: number;
  /**
   * The head start given on day one, so his marker begins at the last open town.
   * Not real listening, so it is left out of the km he is shown.
   */
  baseS?: number;
  /** Town ids reached, in the order he reached them. Never shrinks. */
  arrived: string[];
  /** frenchS at the start of the current leg. */
  legStartS: number;
  /** Towns reached but not yet celebrated: shown one by one on the next visit home. */
  pending: string[];
  /** When the journey began (ms). */
  startedAt: number;
}

const townOfShow = (show: string) => ROUTE.find((t) => t.show === show);

/** True while the journey hides shows: it has begun and a parent hasn't switched it off. */
export const journeyOn = (s: Saved) => !!s.journey && s.settings.journey !== false;

/** Towns on the road: those whose show a parent hasn't switched off. Paris always starts the loop. */
export function activeRoute(s: Saved): Town[] {
  return ROUTE.filter((t, i) => i === 0 || !s.settings.off.includes(t.show));
}

/** Road km from town a to town b, going forward round the loop through any towns in between. */
export function roadKm(a: Town, b: Town): number {
  const i = ROUTE.indexOf(a), j = ROUTE.indexOf(b);
  let km = 0;
  for (let k = i; k !== j; ) {
    k = (k + 1) % ROUTE.length;
    km += ROUTE[k].km;
  }
  return km;
}

export const LOOP_KM = ROUTE.reduce((a, t) => a + t.km, 0);

/** A French show that sits in a town he hasn't reached yet. */
export function isLocked(s: Saved, showId: string): boolean {
  if (!journeyOn(s)) return false;
  const t = townOfShow(showId);
  return !!t && !s.journey!.arrived.includes(t.id);
}

/** The town being driven to, and the one the leg starts from. No next town once every town is open. */
function currentLeg(s: Saved): { prev: Town; next?: Town } {
  const route = activeRoute(s);
  const arrived = s.journey?.arrived ?? [];
  const i = route.findIndex((t) => !arrived.includes(t.id));
  if (i < 0) return { prev: route[route.length - 1] };
  return { prev: route[(i - 1 + route.length) % route.length], next: route[i] };
}

/** Start the journey on first load: the first towns are open, and so is every French show he has played. */
export function initJourney(s: Saved, now: number) {
  if (s.journey) {
    // Journeys started before baseS existed counted the head start as km travelled.
    if (s.journey.baseS === undefined) s.journey.baseS = s.journey.legStartS;
    return;
  }
  const arrived = ROUTE.slice(0, START_TOWNS).map((t) => t.id);
  for (const id of Object.keys(s.played)) {
    const t = townOfShow(id);
    if (t && !arrived.includes(t.id)) arrived.push(t.id);
  }
  s.journey = { frenchS: 0, arrived, legStartS: 0, pending: [], startedAt: now };
  // Put his marker in the last open town before the road ahead, with the km to get there.
  const { prev } = currentLeg(s);
  const startS = roadKm(ROUTE[0], prev) * S_PER_KM;
  s.journey.frenchS = startS;
  s.journey.legStartS = startS;
  s.journey.baseS = startS;
}

/**
 * Count seconds of audio that just played. Only French counts.
 * Returns the towns reached (usually none), which are also queued in journey.pending.
 */
export function addFrenchSeconds(s: Saved, showId: string, seconds: number): Town[] {
  const j = s.journey;
  if (!j || !journeyOn(s) || seconds <= 0 || findItem(showId)?.lang !== "FR") return [];
  j.frenchS += seconds;
  const reached: Town[] = [];
  for (;;) {
    const { prev, next } = currentLeg(s);
    if (!next) break;
    const legS = roadKm(prev, next) * S_PER_KM;
    if (j.frenchS - j.legStartS < legS) break;
    j.arrived.push(next.id);
    j.pending.push(next.id);
    j.legStartS += legS;
    reached.push(next);
  }
  return reached;
}

export type TownState = "open" | "next" | "locked";

export interface TownView {
  town: Town;
  state: TownState;
  /** Road km from Teo to this town; 0 once open. */
  away: number;
}

export interface JourneyView {
  /** Km of French he has really listened to. */
  km: number;
  loopKm: number;
  /** Every town on the road, in route order. */
  towns: TownView[];
  prev: Town;
  /** Undefined once every town is open. */
  next?: Town;
  legKm: number;
  intoKm: number;
  leftKm: number;
  /** Minutes of French to the next town, rounded up. */
  leftMin: number;
  /** 0 to 1 along the current leg. */
  legFrac: number;
  openCount: number;
}

export function journeyView(s: Saved): JourneyView | undefined {
  const j = s.journey;
  if (!j) return undefined;
  const { prev, next } = currentLeg(s);
  const legKm = next ? roadKm(prev, next) : 0;
  const intoKm = next ? Math.min(legKm, Math.max(0, (j.frenchS - j.legStartS) / S_PER_KM)) : 0;
  const leftKm = Math.max(0, Math.ceil(legKm - intoKm));
  const towns = activeRoute(s).map((town): TownView => {
    const open = j.arrived.includes(town.id);
    const away = open || !next ? 0 : leftKm + roadKm(next, town);
    return { town, state: open ? "open" : town === next ? "next" : "locked", away };
  });
  return {
    km: Math.max(0, Math.floor((j.frenchS - (j.baseS ?? 0)) / S_PER_KM)),
    loopKm: LOOP_KM,
    towns,
    prev,
    next,
    legKm,
    intoKm,
    leftKm,
    leftMin: Math.ceil((leftKm * S_PER_KM) / 60),
    legFrac: legKm ? intoKm / legKm : 1,
    openCount: towns.filter((t) => t.state === "open").length,
  };
}

/** The French show "Écouter en français" plays: the one he played last, else the newest town's. */
export function frenchToPlay(s: Saved): string | undefined {
  const open = (id: string) => findItem(id)?.lang === "FR" && !s.settings.off.includes(id) && !isLocked(s, id);
  const played = Object.entries(s.played)
    .filter(([id]) => open(id))
    .sort((a, b) => b[1].at - a[1].at);
  if (played.length) return played[0][0];
  const arrived = s.journey?.arrived ?? [];
  for (let i = arrived.length - 1; i >= 0; i--) {
    const t = ROUTE.find((x) => x.id === arrived[i]);
    if (t && open(t.show)) return t.show;
  }
  return undefined;
}

export const findTown = (id: string) => ROUTE.find((t) => t.id === id);

/** For the arrival screen: the town the last leg into this one started from, and its km. */
export function legInto(s: Saved, townId: string): { from: Town; km: number } | undefined {
  const route = activeRoute(s);
  const i = route.findIndex((t) => t.id === townId);
  if (i < 0) return undefined;
  const from = route[(i - 1 + route.length) % route.length];
  return { from, km: roadKm(from, route[i]) };
}

/** Points along the road for drawing: every town on it, back to the start, and how far Teo has come along them (0 to 1 per segment). */
export function roadProgress(v: JourneyView): { towns: Town[]; doneSegments: number } {
  const towns = v.towns.map((t) => t.town);
  const i = towns.indexOf(v.prev);
  return { towns, doneSegments: v.next ? i + v.legFrac : towns.length };
}
