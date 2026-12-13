import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SAVED, type Saved } from "../lib/store.ts";
import { CATALOGUE, findItem } from "../lib/catalogue.ts";
import {
  LOOP_KM,
  ROUTE,
  S_PER_KM,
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

test("the journey starts in Paris at 0 km with only Paris open", () => {
  const s = started();
  assert.deepEqual(s.journey!.arrived, ["paris"]);
  const v = journeyView(s)!;
  assert.equal(v.km, 0);
  assert.equal(v.prev.id, "paris");
  assert.equal(v.next?.id, "rouen");
  assert.equal(v.leftKm, 135);
  assert.equal(v.doneSegments, 0, "no road is drawn as done");
  assert.equal(v.openCount, 1);
});

test("French shows he has already played stay open, and the road drives through them", () => {
  const s = started((x) => (x.played.contes = { at: 1, n: 3 }));
  assert.ok(!isLocked(s, "contes"));
  assert.ok(isLocked(s, "encore"));
  const v = journeyView(s)!;
  assert.equal(v.next?.id, "msm", "Rouen is already open, so the next town to open is Mont-Saint-Michel");
  assert.equal(v.leftKm, 385);
  assert.equal(v.km, 0);
});

test("a minute of French is 10 km; English and Spanish count nothing", () => {
  const s = started();
  addFrenchSeconds(s, "circle", 600);
  addFrenchSeconds(s, "esopo", 600);
  assert.equal(journeyView(s)!.km, 0);
  addFrenchSeconds(s, "oli", 60);
  assert.equal(journeyView(s)!.km, 10);
  assert.equal(journeyView(s)!.leftKm, 125);
});

test("reaching a town unlocks its show once and carries on down the road", () => {
  const s = started();
  assert.ok(isLocked(s, "contes"));
  const reached = addFrenchSeconds(s, "oli", 145 * S_PER_KM);
  assert.deepEqual(reached.map((t) => t.id), ["rouen"]);
  assert.ok(!isLocked(s, "contes"));
  assert.deepEqual(s.journey!.pending, ["rouen"]);
  const v = journeyView(s)!;
  assert.equal(v.prev.id, "rouen");
  assert.equal(v.next?.id, "msm");
  assert.equal(v.intoKm, 10);
  assert.equal(addFrenchSeconds(s, "oli", 1).length, 0);
});

test("a long listen can pass two towns, in order", () => {
  const s = started();
  const reached = addFrenchSeconds(s, "oli", (135 + 250) * S_PER_KM);
  assert.deepEqual(reached.map((t) => t.id), ["rouen", "msm"]);
});

test("a show a parent switched off is driven past, and the road adds up through it", () => {
  const s = started((x) => (x.settings.off = ["contes"]));
  const v = journeyView(s)!;
  assert.equal(v.next?.id, "msm");
  assert.equal(v.legKm, roadKm(town("paris"), town("msm")));
  assert.equal(v.legKm, 135 + 250);
  assert.ok(!v.towns.some((t) => t.town.id === "rouen"));
});

test("locked shows are hidden from home and never picked or autoplayed", () => {
  const s = started();
  const shelf = homeShelf(s);
  const ids = shelf.groups.flatMap((g) => g.shows.map((c) => c.id));
  assert.ok(!ids.includes("encore"));
  assert.equal(shelf.locked, ROUTE.length - 1);
  for (let i = 0; i < 20; i++) {
    const p = pickNew(s, [], Math.random).item!;
    assert.ok(!isLocked(s, p.id));
  }
  const rel = relatedShow(s, "oli", Date.now());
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
  assert.equal(v.towns.find((t) => t.town.id === "msm")!.away, 135 + 250 - 40);
});

test("Écouter en français plays the French show he played last, else the newest town", () => {
  const s = started();
  assert.equal(frenchToPlay(s), "oli");
  s.played.contes = { at: 5, n: 1 };
  s.played.circle = { at: 9, n: 1 };
  s.journey!.arrived.push("rouen");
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

test("a journey saved by the first version is rebuilt from Paris with only real listening", () => {
  const s = structuredClone(DEFAULT_SAVED);
  s.played.bateaux = { at: 1, n: 1 };
  // The first version: head start to Nantes (565 km), then 30 km of real French.
  (s as any).journey = { frenchS: 595 * S_PER_KM, legStartS: 565 * S_PER_KM, baseS: 565 * S_PER_KM,
    arrived: ["paris", "rouen", "msm", "nantes"], pending: [], startedAt: 1 };
  initJourney(s, 2);
  const v = journeyView(s)!;
  assert.equal(v.km, 30);
  assert.deepEqual(s.journey!.arrived, ["paris", "nantes"]);
  assert.equal(v.next?.id, "rouen");
  assert.equal(v.leftKm, 105);
  assert.equal(v.doneSegments, 30 / 135);
});
