// The home screen: every show a parent has left on, in one scrolling list.
// Pure functions over the saved state, so they can be tested without a browser.

import { findItem, type CatalogueItem, type Lang } from "./catalogue.ts";
import { availableShows, enabledShows } from "./session.ts";
import { posKey, type Saved } from "./store.ts";

export const LANG_ORDER: Lang[] = ["FR", "EN", "ES"];
export const LANG_NAME: Record<Lang, string> = { FR: "Français", EN: "English", ES: "Español" };

export interface ShelfGroup {
  lang: Lang;
  shows: CatalogueItem[];
}

export interface Shelf {
  /** What played last, shown big at the top. None until something has played. */
  cont?: CatalogueItem;
  /** Every enabled show, grouped by language, in catalogue order so tiles never move around. */
  groups: ShelfGroup[];
  /** French shows still waiting in towns on the map. */
  locked: number;
}

export function homeShelf(s: Saved): Shelf {
  const on = availableShows(s);
  const last = s.lastItem && on.some((c) => c.id === s.lastItem) ? findItem(s.lastItem) : undefined;
  const groups = LANG_ORDER.map((lang) => ({ lang, shows: on.filter((c) => c.lang === lang) })).filter(
    (g) => g.shows.length,
  );
  return { cont: last, groups, locked: enabledShows(s).length - on.length };
}

/**
 * How far into its current episode a show is, 0 to 100. Uses only saved positions,
 * so the home screen doesn't need every feed loaded to draw its bars.
 */
export function showProgress(s: Saved, id: string): number {
  const ep = s.current[id];
  const p = ep ? s.pos[posKey(id, ep)] : undefined;
  if (!p || !p.d || p.done) return 0;
  return Math.min(100, Math.max(0, (p.t / p.d) * 100));
}
