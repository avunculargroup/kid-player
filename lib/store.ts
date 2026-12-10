// Everything Teo's player remembers lives on the phone, in localStorage.
// Positions are saved per episode (and per book chapter), so coming back to any
// story picks up exactly where he stopped.

import { DEFAULT_SLOTS } from "./catalogue.ts";
import type { Episode } from "./feed.ts";

export type TimerMin = 0 | 30 | 60;

export interface Settings {
  slots: [string, string];
  autoNext: boolean;
  timerMin: TimerMin;
  offline: boolean;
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
  v: 1;
  settings: Settings;
  /** The episode each show is on: itemId → episodeId. */
  current: Record<string, string>;
  /** itemId|episodeId → position. */
  pos: Record<string, Position>;
}

export interface ShowFeed {
  id: string;
  title: string;
  cover: string;
  kind: "podcast" | "book";
  episodes: Episode[];
}

const KEY = "teo:v1";
const FEED_KEY = (id: string) => `teo:feed:${id}`;
const MAX_POSITIONS = 800;

export const DEFAULT_SAVED: Saved = {
  v: 1,
  settings: { slots: [...DEFAULT_SLOTS], autoNext: true, timerMin: 0, offline: false },
  current: {},
  pos: {},
};

export const posKey = (itemId: string, episodeId: string) => `${itemId}|${episodeId}`;

export function load(): Saved {
  if (typeof localStorage === "undefined") return structuredClone(DEFAULT_SAVED);
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_SAVED);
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
