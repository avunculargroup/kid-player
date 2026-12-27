// Everything Teo's player remembers lives on the phone, in localStorage.
// Positions are saved per episode (and per book chapter), so coming back to any
// story picks up exactly where he stopped.

import type { Episode } from "./feed.ts";
import type { Journey } from "./journey.ts";

export type TimerMin = 0 | 30 | 60;

export interface Settings {
  timerMin: TimerMin;
  offline: boolean;
  /** Show ids a parent has switched off: they never appear on Teo's home screen. */
  off: string[];
  /** The French map adventure: French minutes move Teo round France and unlock shows. */
  journey: boolean;
}

/** One stretch of listening. Ends after 30 minutes with no audio playing. */
export interface Session {
  /** ms, first second of playback. */
  start: number;
  /** ms, last second of playback (moves forward while he listens). */
  end: number;
  /** Seconds of audio actually playing. */
  playedS: number;
  /** Show ids, in the order they played. */
  items: string[];
}

/** The home screen for the current session. Fixed until the session ends. */
export interface Cards {
  /** Only before anything has been played: fills the Continue spot with a second new pick. */
  first?: string;
  newPick: string;
  surprise: string;
  /** Teo has unwrapped the surprise this session. */
  revealed: boolean;
}

export interface Position {
  /** Seconds listened into the episode. */
  t: number;
  /** Episode length in seconds, once known. */
  d: number;
  done?: boolean;
  /** When it was last saved (ms). */
  at: number;
}

export interface Saved {
  v: 2;
  settings: Settings;
  /** The episode each show is on: itemId → episodeId. */
  current: Record<string, string>;
  /** itemId|episodeId → position. */
  pos: Record<string, Position>;
  /** The show that played last: it is the Continue card. */
  lastItem?: string;
  cards?: Cards;
  /** Where the new pick's language cycle (FR, EN, FR, ES) is. */
  langTurn: number;
  /** Per show: when it last played (ms) and in how many sessions. */
  played: Record<string, { at: number; n: number }>;
  /** Shows with no unfinished episodes left, and when that was found (ms). */
  finished: Record<string, number>;
  /** The session in progress, if any. */
  open?: Session;
  /** Closed sessions, newest last, 90 days kept. */
  history: Session[];
  /** The French map adventure. Created on first load. */
  journey?: Journey;
}

export interface ShowFeed {
  id: string;
  title: string;
  cover: string;
  kind: "podcast" | "book";
  episodes: Episode[];
}

const KEY = "teo:v2";
const OLD_KEY = "teo:v1";
const FEED_KEY = (id: string) => `teo:feed:${id}`;
const MAX_POSITIONS = 800;

export const DEFAULT_SAVED: Saved = {
  v: 2,
  settings: { timerMin: 0, offline: false, off: [], journey: true },
  current: {},
  pos: {},
  langTurn: 0,
  played: {},
  finished: {},
  history: [],
};

/** Version 1 kept two fixed slots and positions. Keep every position; work out what played last. */
export function migrateV1(old: { settings?: { timerMin?: TimerMin; offline?: boolean }; current?: Record<string, string>; pos?: Record<string, Position> }): Saved {
  const s = structuredClone(DEFAULT_SAVED);
  s.current = { ...(old.current ?? {}) };
  s.pos = { ...(old.pos ?? {}) };
  s.settings.timerMin = old.settings?.timerMin ?? 0;
  s.settings.offline = old.settings?.offline ?? false;
  let latest = 0;
  for (const [k, p] of Object.entries(s.pos)) {
    const item = k.split("|")[0];
    const prev = s.played[item];
    if (!prev || p.at > prev.at) s.played[item] = { at: p.at, n: 1 };
    if (p.at > latest) {
      latest = p.at;
      s.lastItem = item;
    }
  }
  return s;
}

export const posKey = (itemId: string, episodeId: string) => `${itemId}|${episodeId}`;

export function load(): Saved {
  if (typeof localStorage === "undefined") return structuredClone(DEFAULT_SAVED);
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const old = localStorage.getItem(OLD_KEY);
      return old ? migrateV1(JSON.parse(old)) : structuredClone(DEFAULT_SAVED);
    }
    const s = JSON.parse(raw) as Saved;
    return {
      ...structuredClone(DEFAULT_SAVED),
      ...s,
      settings: { ...DEFAULT_SAVED.settings, ...s.settings },
    };
  } catch {
    return structuredClone(DEFAULT_SAVED);
  }
}

export function save(s: Saved) {
  try {
    const keys = Object.keys(s.pos);
    if (keys.length > MAX_POSITIONS) {
      // Forget the oldest positions; recent ones are what matter.
      keys.sort((a, b) => s.pos[a].at - s.pos[b].at);
      for (const k of keys.slice(0, keys.length - MAX_POSITIONS)) delete s.pos[k];
    }
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or private mode: nothing more we can do */
  }
}

/**
 * Which episode a show should play when Teo taps it:
 * the one he was on, unless he finished it; then the next one he hasn't finished.
 */
export function chooseEpisode(saved: Saved, feed: ShowFeed): Episode | undefined {
  const eps = feed.episodes;
  if (!eps.length) return undefined;
  const curId = saved.current[feed.id];
  const curIdx = curId ? eps.findIndex((e) => e.id === curId) : -1;
  const isDone = (e: Episode) => !!saved.pos[posKey(feed.id, e.id)]?.done;

  if (curIdx >= 0 && !isDone(eps[curIdx])) return eps[curIdx];
  const start = curIdx >= 0 ? curIdx + 1 : 0;
  for (let i = start; i < eps.length; i++) if (!isDone(eps[i])) return eps[i];
  for (let i = 0; i < start; i++) if (!isDone(eps[i])) return eps[i];
  return eps[0];
}

/** True when every episode of the show has been heard to the end. */
export function isFinished(saved: Saved, feed: ShowFeed): boolean {
  return feed.episodes.length > 0 && feed.episodes.every((e) => saved.pos[posKey(feed.id, e.id)]?.done);
}

/**
 * Open a show: like chooseEpisode, but a show heard to the very end starts over. Its episodes are
 * marked unheard again, so the second listen runs all the way through too. Changes `saved`.
 */
export function openEpisode(saved: Saved, feed: ShowFeed): Episode | undefined {
  if (isFinished(saved, feed)) {
    for (const e of feed.episodes) delete saved.pos[posKey(feed.id, e.id)];
    delete saved.current[feed.id];
  }
  return chooseEpisode(saved, feed);
}

/**
 * The next episode he hasn't finished after this one, wrapping round to earlier ones.
 * Never the episode itself. Undefined when the show has nothing left.
 */
export function nextUnfinished(saved: Saved, feed: ShowFeed, afterId: string): Episode | undefined {
  const eps = feed.episodes;
  const i = eps.findIndex((e) => e.id === afterId);
  for (let k = 1; k <= eps.length; k++) {
    const e = eps[(i + k + eps.length) % eps.length];
    if (e.id !== afterId && !saved.pos[posKey(feed.id, e.id)]?.done) return e;
  }
  return undefined;
}

/** The episode after this one in play order, or undefined at the end. */
export function nextEpisode(feed: ShowFeed, episodeId: string): Episode | undefined {
  const i = feed.episodes.findIndex((e) => e.id === episodeId);
  return i >= 0 ? feed.episodes[i + 1] : undefined;
}

/** Where to start an episode: the saved spot, unless it was nearly over. */
export function resumeAt(p: Position | undefined): number {
  if (!p || p.done) return 0;
  if (p.d && p.t > p.d - 5) return 0;
  return Math.max(0, p.t - 2); // step back 2s so he catches the last words
}

// ---- feed cache, so the home screen can start playback instantly ----

export function cachedFeed(id: string): ShowFeed | undefined {
  try {
    const raw = localStorage.getItem(FEED_KEY(id));
    return raw ? (JSON.parse(raw).data as ShowFeed) : undefined;
  } catch {
    return undefined;
  }
}

function cachedAt(id: string): number {
  try {
    const raw = localStorage.getItem(FEED_KEY(id));
    return raw ? (JSON.parse(raw).at as number) : 0;
  } catch {
    return 0;
  }
}

const FRESH_MS = 1000 * 60 * 60 * 6;

export async function fetchFeed(id: string, force = false): Promise<ShowFeed | undefined> {
  if (!force && Date.now() - cachedAt(id) < FRESH_MS) return cachedFeed(id);
  try {
    const res = await fetch(`/api/feed/${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as ShowFeed;
    try {
      localStorage.setItem(FEED_KEY(id), JSON.stringify({ at: Date.now(), data }));
    } catch {
      /* ignore quota errors */
    }
    return data;
  } catch {
    return cachedFeed(id); // offline or feed down: use what we have
  }
}
