// The French map adventure: minutes of French move Teo along a road round France.
// Each town holds one French show, which unlocks when he arrives.
// Pure functions over the saved state, so they can be tested without a browser.
// Plan: "French map adventure: implementation plan".

import { findItem } from "./catalogue.ts";
import type { Saved } from "./store.ts";

export const KM_PER_MIN = 10;
/** Seconds of French for 1 km. */
export const S_PER_KM = 60 / KM_PER_MIN;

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
  /** Seconds of French he has really heard. His place on the road is this many km from Paris (capped at the full loop). */
  frenchS: number;
  /** Town ids open, in the order they opened. Never shrinks. */
  arrived: string[];
  /** Towns reached but not yet celebrated: shown one by one on the next visit home. */
  pending: string[];
  /** When the journey began (ms). */
  startedAt: number;
  /** 2: the journey starts in Paris at 0 km. Older saves gave a head start to Nantes and are rebuilt on load. */
  v?: 2;
}

const townOfShow = (show: string) => ROUTE.find((t) => t.show === show);

/** True while the journey hides shows: it has begun and a parent hasn't switched it off. */
export const journeyOn = (s: Saved) => !!s.journey && s.settings.journey !== false;

/** Towns on the road: those whose show a parent hasn't switched off. Paris always starts the loop. */
export function activeRoute(s: Saved): Town[] {
  return ROUTE.filter((t, i) => i === 0 || !s.settings.off.includes(t.show));
}

/** Road km from Paris to each town, in route order. */
const FROM_PARIS = ROUTE.map((_, i) => ROUTE.slice(1, i + 1).reduce((a, t) => a + t.km, 0));
export const LOOP_KM = ROUTE.reduce((a, t) => a + t.km, 0);
/** Road km from Paris to a town. */
export const kmFromParis = (t: Town) => FROM_PARIS[ROUTE.indexOf(t)];

/** Road km from town a to town b, going forward round the loop through any towns in between. */
export function roadKm(a: Town, b: Town): number {
  const d = kmFromParis(b) - kmFromParis(a);
  return d > 0 ? d : d + LOOP_KM;
}

/** A French show that sits in a town he hasn't reached yet. Shows with no town are always open. */
export function isLocked(s: Saved, showId: string): boolean {
  if (!journeyOn(s)) return false;
  const t = townOfShow(showId);
  return !!t && !s.journey!.arrived.includes(t.id);
}

/** Km from Paris along the road. */
const roadPos = (j: Journey) => Math.min(LOOP_KM, j.frenchS / S_PER_KM);

/** Open towns: Paris, and every town whose French show he has already played. */
function startTowns(s: Saved): string[] {
  const arrived = [ROUTE[0].id];
  for (const id of Object.keys(s.played)) {
    const t = townOfShow(id);
    if (t && !arrived.includes(t.id)) arrived.push(t.id);
  }
  return arrived;
}

/** Start the journey on first load, in Paris at 0 km. Also rebuilds journeys saved by the first version. */
export function initJourney(s: Saved, now: number) {
  const old = s.journey as (Journey & { legStartS?: number; baseS?: number }) | undefined;
  if (old?.v === 2) return;
  if (!old) {
    s.journey = { frenchS: 0, arrived: startTowns(s), pending: [], startedAt: now, v: 2 };
    return;
  }
  // The first version started his marker at Nantes, 565 km down the road. Keep only what he really heard.
  const real = Math.max(0, old.frenchS - (old.baseS ?? old.legStartS ?? 0));
  const j: Journey = { frenchS: real, arrived: startTowns(s), pending: [], startedAt: old.startedAt, v: 2 };
  for (const t of activeRoute(s)) if (kmFromParis(t) > 0 && kmFromParis(t) <= roadPos(j) && !j.arrived.includes(t.id)) j.arrived.push(t.id);
  s.journey = j;
}

/**
 * Count seconds of audio that just played. Only French counts.
 * Returns the towns reached (usually none), which are also queued in journey.pending.
 */
export function addFrenchSeconds(s: Saved, showId: string, seconds: number): Town[] {
  const j = s.journey;
  if (!j || !journeyOn(s) || seconds <= 0 || findItem(showId)?.lang !== "FR") return [];
  const before = roadPos(j);
  j.frenchS += seconds;
  const after = roadPos(j);
  const reached = activeRoute(s).filter((t) => {
    const km = kmFromParis(t);
    return km > before && km <= after && !j.arrived.includes(t.id);
  });
  for (const t of reached) {
    j.arrived.push(t.id);
    j.pending.push(t.id);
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
  /** The last town he drove through. */
  prev: Town;
  /** The next town still to open. Undefined once every town is open. */
  next?: Town;
  /** Km from prev to next. */
  legKm: number;
  intoKm: number;
  leftKm: number;
  /** Minutes of French to the next town, rounded up. */
  leftMin: number;
  /** 0 to 1 along prev to next. */
  legFrac: number;
  openCount: number;
  /** For drawing: how far along the road he is, counted in segments between the towns on it (1.5 = halfway between the 2nd and 3rd). */
  doneSegments: number;
}

export function journeyView(s: Saved): JourneyView | undefined {
  const j = s.journey;
  if (!j) return undefined;
  const route = activeRoute(s);
  const pos = roadPos(j);
  // The town he last drove through, and the one after it on the road (Paris again at the end of the loop).
  let i = 0;
  while (i + 1 < route.length && kmFromParis(route[i + 1]) <= pos) i++;
  const prev = route[i];
  const segEnd = i + 1 < route.length ? kmFromParis(route[i + 1]) : LOOP_KM;
  const segLen = segEnd - kmFromParis(prev);
  const doneSegments = pos >= LOOP_KM ? route.length : i + (segLen ? (pos - kmFromParis(prev)) / segLen : 0);

  const next = route.find((t) => kmFromParis(t) > pos && !j.arrived.includes(t.id));
  const legKm = next ? kmFromParis(next) - kmFromParis(prev) : 0;
  const intoKm = next ? pos - kmFromParis(prev) : 0;
  const leftKm = next ? Math.max(0, Math.ceil(kmFromParis(next) - pos)) : 0;
  const towns = route.map((town): TownView => {
    const open = j.arrived.includes(town.id);
    const away = open ? 0 : Math.max(0, Math.ceil(kmFromParis(town) - pos));
    return { town, state: open ? "open" : town === next ? "next" : "locked", away };
  });
  return {
    km: Math.floor(j.frenchS / S_PER_KM),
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
    doneSegments,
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

/** For the arrival screen: the town on the road before this one, and the km between them. */
export function legInto(s: Saved, townId: string): { from: Town; km: number } | undefined {
  const route = activeRoute(s);
  const i = route.findIndex((t) => t.id === townId);
  if (i < 0) return undefined;
  const from = route[(i - 1 + route.length) % route.length];
  return { from, km: roadKm(from, route[i]) };
}

/** Points along the road for drawing: every town on it, back to the start, and how far Teo has come. */
export function roadProgress(v: JourneyView): { towns: Town[]; doneSegments: number } {
  return { towns: v.towns.map((t) => t.town), doneSegments: v.doneSegments };
}
