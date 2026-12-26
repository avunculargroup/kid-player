// Sessions, the three home cards, and what plays when a show runs out.
// Pure functions over the saved state, so they can be tested without a browser.
// Spec: "Teo's player: sessions and choices spec".

import { CATALOGUE, findItem, type CatalogueItem, type Lang } from "./catalogue.ts";
import { isLocked } from "./journey.ts";
import type { Saved, Session } from "./store.ts";

/** A session ends after this long with no audio playing. Only then do the cards change. */
export const GAP_MS = 30 * 60 * 1000;
/** New picks cycle through these languages, one per session: about half French. */
export const LANG_CYCLE: Lang[] = ["FR", "EN", "FR", "ES"];
/** Surprise me picks shows he hasn't heard for at least this long (or never). */
export const SURPRISE_STALE_MS = 14 * 24 * 3600 * 1000;
/** A related show prefers shows not played for this long. */
export const RELATED_RECENT_MS = 7 * 24 * 3600 * 1000;
export const HISTORY_MS = 90 * 24 * 3600 * 1000;

export type Rng = () => number;

const DAY = 24 * 3600 * 1000;

/** Shows a parent hasn't switched off. Falls back to everything if they switched off all of them. */
export function enabledShows(s: Saved): CatalogueItem[] {
  const on = CATALOGUE.filter((c) => !s.settings.off.includes(c.id));
  return on.length ? on : CATALOGUE;
}

/** Shows Teo can play now: switched on, and not waiting in a town on the French map he hasn't reached. */
export function availableShows(s: Saved): CatalogueItem[] {
  return enabledShows(s).filter((c) => !isLocked(s, c.id));
}

const lastAt = (s: Saved, id: string) => s.played[id]?.at ?? 0;

/** The show on the Continue card: what played last, unless a parent switched it off. */
export function continueItem(s: Saved): string | undefined {
  if (!s.lastItem) return s.cards?.first;
  if (!s.settings.off.includes(s.lastItem)) return s.lastItem;
  return relatedShow(s, s.lastItem, Date.now())?.id;
}

/** Pick one show from the list: never-played first, then least recently played; ties broken at random. */
function pickFresh(list: CatalogueItem[], s: Saved, rng: Rng): CatalogueItem | undefined {
  if (!list.length) return undefined;
  const score = (c: CatalogueItem) => lastAt(s, c.id);
  const best = Math.min(...list.map(score));
  const tied = list.filter((c) => score(c) === best);
  return tied[Math.floor(rng() * tied.length) % tied.length];
}

/** A new pick: in the cycle's language, not finished, not the Continue show, not last session's picks. */
export function pickNew(s: Saved, exclude: string[], rng: Rng): { item?: CatalogueItem; turn: number } {
  const pool = availableShows(s).filter((c) => !exclude.includes(c.id));
  const unfinished = pool.filter((c) => !s.finished[c.id]);
  for (let k = 0; k < LANG_CYCLE.length; k++) {
    const turn = (s.langTurn + k) % LANG_CYCLE.length;
    const item = pickFresh(unfinished.filter((c) => c.lang === LANG_CYCLE[turn]), s, rng);
    if (item) return { item, turn };
  }
  // Every language is used up: anything not excluded, least recently played first.
  return { item: pickFresh(unfinished.length ? unfinished : pool, s, rng), turn: s.langTurn };
}

/** Surprise me: anything he hasn't heard in 14 days, in another language from the new pick. */
export function pickSurprise(s: Saved, exclude: string[], avoidLang: Lang | undefined, now: number, rng: Rng): CatalogueItem | undefined {
  const pool = availableShows(s).filter((c) => !exclude.includes(c.id));
  const stale = pool.filter((c) => now - lastAt(s, c.id) >= SURPRISE_STALE_MS);
  const otherLang = stale.filter((c) => c.lang !== avoidLang);
  const list = otherLang.length ? otherLang : stale;
  if (list.length) return list[Math.floor(rng() * list.length) % list.length];
  return pickFresh(pool, s, rng);
}

/** Fresh cards for a new session. Mutates s.cards and s.langTurn. */
export function rotateCards(s: Saved, now: number, rng: Rng = Math.random) {
  const prev = s.cards;
  const cont = s.lastItem;
  const exclude = [cont, prev?.newPick, prev?.surprise, prev?.first].filter(Boolean) as string[];

  let first: string | undefined;
  if (!cont) {
    // First launch: the Continue spot becomes a second new pick.
    const a = pickNew(s, exclude, rng);
    if (a.item) {
      first = a.item.id;
      exclude.push(first);
      s.langTurn = (a.turn + 1) % LANG_CYCLE.length;
    }
  }
  let np = pickNew(s, exclude, rng);
  if (first && np.item?.lang === findItem(first)?.lang) {
    // Try the next language so the two pictures differ.
    const alt = pickNew({ ...s, langTurn: (np.turn + 1) % LANG_CYCLE.length }, exclude, rng);
    if (alt.item && alt.item.lang !== findItem(first)?.lang) np = alt;
  }
  const newPick = np.item?.id ?? CATALOGUE[0].id;
  s.langTurn = (np.turn + 1) % LANG_CYCLE.length;
  const surprise = pickSurprise(s, [...exclude, newPick], findItem(newPick)?.lang, now, rng)?.id ?? CATALOGUE[1].id;
  s.cards = { first, newPick, surprise, revealed: false };
}

/** Close the open session if it has been quiet for 30 minutes. Returns true if it closed. */
export function closeIfStale(s: Saved, now: number): boolean {
  if (!s.open || now - s.open.end < GAP_MS) return false;
  if (s.open.playedS >= 1) s.history.push(s.open);
  s.open = undefined;
  s.history = s.history.filter((h) => now - h.end < HISTORY_MS);
  return true;
}

/**
 * Call whenever home is about to show (open, return from playing, phone unlocked).
 * Ends a quiet session and rotates the cards; within a session it changes nothing.
 */
export function refreshHome(s: Saved, now: number, rng: Rng = Math.random): boolean {
  const closed = closeIfStale(s, now);
  if (closed || !s.cards) {
    rotateCards(s, now, rng);
    return true;
  }
  return closed;
}

/**
 * Count real listening. Call with the seconds of audio that just played.
 * Opens a session on the first second; a quiet gap of 30 minutes closes it first (and rotates the cards).
 */
export function tick(s: Saved, itemId: string, seconds: number, now: number, rng: Rng = Math.random) {
  if (seconds <= 0) return;
  if (closeIfStale(s, now)) rotateCards(s, now, rng);
  if (!s.open) s.open = { start: now - seconds * 1000, end: now, playedS: 0, items: [] };
  const o = s.open;
  o.playedS += seconds;
  o.end = now;
  const firstTimeThisSession = !o.items.includes(itemId);
  if (o.items[o.items.length - 1] !== itemId) o.items.push(itemId);
  s.played[itemId] = { at: now, n: (s.played[itemId]?.n ?? 0) + (firstTimeThisSession ? 1 : 0) };
  s.lastItem = itemId;
  if (s.cards?.first) s.cards.first = undefined;
}

/**
 * The show to move on to when one runs out: same language, same kind, not finished,
 * not played in the last 7 days, then fewest plays. Language is the last rule to give way.
 * Once every other show is finished, finished ones count again rather than leave silence.
 */
export function relatedShow(s: Saved, fromId: string, now: number): CatalogueItem | undefined {
  const from = findItem(fromId);
  const others = availableShows(s).filter((c) => c.id !== fromId);
  const unfinished = others.filter((c) => !s.finished[c.id]);
  const pool = unfinished.length ? unfinished : others;
  if (!pool.length) return undefined;
  const rank = (c: CatalogueItem) => [
    c.lang === from?.lang ? 0 : 1,
    c.kind === from?.kind ? 0 : 1,
    now - lastAt(s, c.id) < RELATED_RECENT_MS ? 1 : 0,
    s.played[c.id]?.n ?? 0,
    lastAt(s, c.id),
  ];
  return [...pool].sort((a, b) => {
    const ra = rank(a), rb = rank(b);
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
    return a.id < b.id ? -1 : 1;
  })[0];
}

// ---------- history for parent setup ----------

/** All sessions, newest first, the open one included. */
export function allSessions(s: Saved): Session[] {
  const list = [...s.history];
  if (s.open && s.open.playedS >= 1) list.push(s.open);
  return list.reverse();
}

/** Monday 00:00 of this week, local time. */
export function weekStart(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const back = (d.getDay() + 6) % 7;
  return d.getTime() - back * DAY;
}

export function weekTotals(s: Saved, now: number): { seconds: number; sessions: number } {
  const from = weekStart(now);
  const list = allSessions(s).filter((x) => x.end >= from);
  return { seconds: list.reduce((a, x) => a + x.playedS, 0), sessions: list.length };
}

/** "1 h 38 min", "47 min", "0 min". */
export function fmtDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const h = Math.floor(m / 60);
  return h ? `${h} h ${m % 60} min` : `${m} min`;
}
