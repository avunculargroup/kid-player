import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SAVED, type Saved } from "../lib/store.ts";
import { CATALOGUE, findItem } from "../lib/catalogue.ts";
import {
  LOOP_KM,
  ROUTE,
  S_PER_KM,
  START_TOWNS,
  addFrenchSeconds,
  frenchToPlay,
  initJourney,
  isLocked,
  journeyView,
  roadKm,
} from "../lib/journey.ts";
import { availableShows, pickNew, relatedShow } from "../lib/session.ts";
import { homeShelf } from "../lib/shelf.ts";

const started = (mutate?: (s: Saved) => void) => {
  const s = structuredClone(DEFAULT_SAVED);
  mutate?.(s);
  initJourney(s, 1);
  return s;
};
const town = (id: string) => ROUTE.find((t) => t.id === id)!;

test("every town holds a different French show; French shows with no town are never locked", () => {
  const shows = ROUTE.map((t) => t.show);
  assert.equal(new Set(shows).size, shows.length);
  for (const t of ROUTE) assert.equal(findItem(t.show)?.lang, "FR");
  const s = started();
  for (const c of CATALOGUE) if (c.lang === "FR" && !shows.includes(c.id)) assert.ok(!isLocked(s, c.id));
  assert.equal(LOOP_KM, 3625);
});

test("the journey starts with the first towns open and the marker in the last of them", () => {
  const s = started();
  assert.deepEqual(s.journey!.arrived, ["paris", "rouen", "msm", "nantes"]);
  const v = journeyView(s)!;
  assert.equal(v.prev.id, "nantes");
  assert.equal(v.next?.id, "larochelle");
  assert.equal(v.km, 0, "the head start to Nantes is not km he listened to");
  assert.equal(v.leftKm, 140);
  assert.equal(v.openCount, START_TOWNS);
});

test("French shows he has already played stay open", () => {
  const s = started((x) => (x.played.bestioles = { at: 1, n: 3 }));
  assert.ok(!isLocked(s, "bestioles"));
  assert.ok(isLocked(s, "encore"));
});

test("a minute of French is 10 km; English and Spanish count nothing", () => {
  const s = started();
  const km0 = journeyView(s)!.km;
  addFrenchSeconds(s, "circle", 600);
  addFrenchSeconds(s, "esopo", 600);
  assert.equal(journeyView(s)!.km, km0);
  addFrenchSeconds(s, "oli", 60);
  assert.equal(journeyView(s)!.km, km0 + 10);
  assert.equal(journeyView(s)!.leftKm, 130);
});

test("reaching a town unlocks its show once and carries the extra km on", () => {
  const s = started();
  assert.ok(isLocked(s, "iletait1"));
  const reached = addFrenchSeconds(s, "oli", 150 * S_PER_KM);
  assert.deepEqual(reached.map((t) => t.id), ["larochelle"]);
  assert.ok(!isLocked(s, "iletait1"));
  assert.deepEqual(s.journey!.pending, ["larochelle"]);
  const v = journeyView(s)!;
  assert.equal(v.next?.id, "bordeaux");
  assert.equal(v.intoKm, 10);
  assert.equal(addFrenchSeconds(s, "oli", 1).length, 0);
});

test("a long listen can pass two towns, in order", () => {
  const s = started();
  const reached = addFrenchSeconds(s, "oli", (140 + 185) * S_PER_KM);
  assert.deepEqual(reached.map((t) => t.id), ["larochelle", "bordeaux"]);
});

test("a show a parent switched off is driven past, and the road adds up through it", () => {
  const s = started((x) => (x.settings.off = ["iletait1"]));
  const v = journeyView(s)!;
  assert.equal(v.next?.id, "bordeaux");
  assert.equal(v.legKm, roadKm(town("nantes"), town("bordeaux")));
  assert.equal(v.legKm, 140 + 185);
  assert.ok(!v.towns.some((t) => t.town.id === "larochelle"));
});

test("locked shows are hidden from home and never picked or autoplayed", () => {
  const s = started();
  const shelf = homeShelf(s);
  const ids = shelf.groups.flatMap((g) => g.shows.map((c) => c.id));
  assert.ok(!ids.includes("encore"));
  assert.equal(shelf.locked, ROUTE.length - START_TOWNS);
  for (let i = 0; i < 20; i++) {
    const p = pickNew(s, [], Math.random).item!;
    assert.ok(!isLocked(s, p.id));
  }
  const rel = relatedShow(s, "bateaux", Date.now());
  assert.ok(rel && !isLocked(s, rel.id));
});

test("switching the journey off shows every show again and keeps the km", () => {
  const s = started();
  addFrenchSeconds(s, "oli", 60);
  s.settings.journey = false;
  assert.equal(availableShows(s).length, CATALOGUE.length);
  assert.equal(homeShelf(s).locked, 0);
  assert.equal(addFrenchSeconds(s, "oli", 600).length, 0);
  s.settings.journey = true;
  assert.equal(journeyView(s)!.km, 10);
});

test("no journey yet (old saved state): nothing is locked", () => {
  const s = structuredClone(DEFAULT_SAVED);
  assert.ok(!isLocked(s, "encore"));
  assert.equal(journeyView(s), undefined);
  assert.equal(addFrenchSeconds(s, "oli", 600).length, 0);
});

test("away counts the road from Teo to each locked town", () => {
  const s = started();
  addFrenchSeconds(s, "oli", 40 * S_PER_KM);
  const v = journeyView(s)!;
  const bdx = v.towns.find((t) => t.town.id === "bordeaux")!;
  assert.equal(bdx.away, 100 + 185);
});

test("Écouter en français plays the French show he played last, else the newest town", () => {
  const s = started();
  assert.equal(frenchToPlay(s), "bateaux");
  s.played.contes = { at: 5, n: 1 };
  s.played.circle = { at: 9, n: 1 };
  assert.equal(frenchToPlay(s), "contes");
});

test("after the last town, nothing is locked and there is no next town", () => {
  const s = started();
  addFrenchSeconds(s, "oli", LOOP_KM * S_PER_KM);
  const v = journeyView(s)!;
  assert.equal(v.next, undefined);
  assert.equal(v.openCount, ROUTE.length);
  assert.equal(homeShelf(s).locked, 0);
});

test("a journey saved before the fix stops counting the head start as km", () => {
  const s = started();
  delete s.journey!.baseS;
  addFrenchSeconds(s, "oli", 3 * 60);
  assert.equal(journeyView(s)!.km, 565 + 30);
  initJourney(s, 2);
  assert.equal(journeyView(s)!.km, 30);
  assert.equal(journeyView(s)!.leftKm, 110);
});
