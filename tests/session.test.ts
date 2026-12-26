import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SAVED, migrateV1, isFinished, posKey, type ShowFeed } from "../lib/store.ts";
import {
  GAP_MS,
  allSessions,
  continueItem,
  fmtDuration,
  refreshHome,
  relatedShow,
  rotateCards,
  tick,
  weekTotals,
} from "../lib/session.ts";
import { CATALOGUE, findItem } from "../lib/catalogue.ts";

const fresh = () => structuredClone(DEFAULT_SAVED);
const rng = () => 0;
const T0 = new Date("2026-12-10T07:40:00").getTime();
const MIN = 60_000;
const lang = (id?: string) => (id ? findItem(id)?.lang : undefined);

test("first launch: two different-language picks and a surprise, all different", () => {
  const s = fresh();
  refreshHome(s, T0, rng);
  const c = s.cards!;
  assert.ok(c.first && c.newPick && c.surprise);
  assert.equal(new Set([c.first, c.newPick, c.surprise]).size, 3);
  assert.notEqual(lang(c.first), lang(c.newPick));
  assert.notEqual(lang(c.newPick), lang(c.surprise));
  assert.equal(continueItem(s), c.first);
});

test("cards stay the same within a session, even after a short break", () => {
  const s = fresh();
  refreshHome(s, T0, rng);
  const before = JSON.stringify(s.cards);
  tick(s, "bestioles", 1, T0 + MIN);
  tick(s, "bestioles", 1, T0 + 20 * MIN); // a 19-minute pause
  refreshHome(s, T0 + 40 * MIN, rng); // 20 minutes after audio last played
  assert.equal(s.cards!.first, undefined); // once something played, Continue is real
  assert.equal(s.cards!.newPick, JSON.parse(before).newPick);
  assert.equal(s.cards!.surprise, JSON.parse(before).surprise);
});

test("30 minutes of quiet ends the session and rotates the cards", () => {
  const s = fresh();
  refreshHome(s, T0, rng);
  const old = { ...s.cards! };
  for (let i = 1; i <= 60; i++) tick(s, "bestioles", 60, T0 + i * MIN);
  const end = T0 + 60 * MIN;
  assert.equal(refreshHome(s, end + GAP_MS - 1, rng), false);
  assert.equal(refreshHome(s, end + GAP_MS, rng), true);
  assert.equal(s.open, undefined);
  assert.equal(s.history.length, 1);
  assert.equal(s.history[0].playedS, 3600);
  assert.equal(s.history[0].end, end);
  assert.notEqual(s.cards!.newPick, old.newPick);
  assert.notEqual(s.cards!.newPick, "bestioles");
  assert.equal(continueItem(s), "bestioles");
});

test("new picks follow the French, English, French, Spanish cycle", () => {
  const s = fresh();
  s.lastItem = "bestioles";
  const langs: string[] = [];
  for (let i = 0; i < 8; i++) {
    rotateCards(s, T0 + i * 1000, rng);
    langs.push(lang(s.cards!.newPick)!);
  }
  assert.deepEqual(langs, ["FR", "EN", "FR", "ES", "FR", "EN", "FR", "ES"]);
});

test("a language with nothing left is skipped", () => {
  const s = fresh();
  s.lastItem = "bestioles";
  s.langTurn = 3; // Spanish's turn
  for (const c of CATALOGUE) if (c.lang === "ES") s.finished[c.id] = 1;
  rotateCards(s, T0, rng);
  assert.notEqual(lang(s.cards!.newPick), "ES");
});

test("surprise prefers shows not heard in 14 days", () => {
  const s = fresh();
  s.lastItem = "bestioles";
  rotateCards(s, T0, rng);
  const sp = s.cards!.surprise;
  const heard = s.played[sp];
  assert.ok(!heard || T0 - heard.at >= 14 * 24 * 3600 * 1000);
});

test("surprise is fixed for the session: no reroll", () => {
  const s = fresh();
  refreshHome(s, T0, rng);
  s.cards!.revealed = true;
  const sp = s.cards!.surprise;
  refreshHome(s, T0 + 5 * MIN, rng);
  assert.equal(s.cards!.surprise, sp);
  assert.equal(s.cards!.revealed, true);
});

test("related show: same language and kind first, then switches language rather than stop", () => {
  const s = fresh();
  const next = relatedShow(s, "bestioles", T0)!;
  assert.equal(next.lang, "FR");
  assert.equal(next.kind, "podcast");
  // Finish every other French show: it switches language.
  for (const c of CATALOGUE) if (c.lang === "FR" && c.id !== "bestioles") s.finished[c.id] = 1;
  assert.notEqual(relatedShow(s, "bestioles", T0)!.lang, "FR");
});

test("when every show has been heard to the end, a heard one still follows rather than silence", () => {
  const s = fresh();
  for (const c of CATALOGUE) s.finished[c.id] = 1;
  const next = relatedShow(s, "circle", T0);
  assert.ok(next && next.id !== "circle");
  assert.equal(next.lang, "EN");
});

test("related show avoids shows played in the last week", () => {
  const s = fresh();
  const first = relatedShow(s, "bestioles", T0)!;
  s.played[first.id] = { at: T0 - 24 * 3600 * 1000, n: 1 };
  assert.notEqual(relatedShow(s, "bestioles", T0)!.id, first.id);
});

test("a switched-off show never appears and Continue moves on from it", () => {
  const s = fresh();
  s.lastItem = "bestioles";
  s.settings.off = ["bestioles", "oli"];
  for (let i = 0; i < 6; i++) {
    rotateCards(s, T0 + i, rng);
    assert.ok(!["bestioles", "oli"].includes(s.cards!.newPick));
    assert.ok(!["bestioles", "oli"].includes(s.cards!.surprise));
  }
  const cont = continueItem(s);
  assert.ok(cont && cont !== "bestioles");
});

test("history keeps listened time only, newest first, open session included", () => {
  const s = fresh();
  tick(s, "oli", 30, T0);
  tick(s, "oli", 30, T0 + MIN);
  tick(s, "encore", 60, T0 + 2 * MIN);
  refreshHome(s, T0 + 2 * MIN + GAP_MS, rng);
  tick(s, "encore", 90, T0 + 3 * 3600 * 1000);
  const list = allSessions(s);
  assert.equal(list.length, 2);
  assert.equal(list[0].playedS, 90);
  assert.deepEqual(list[1].items, ["oli", "encore"]);
  assert.equal(list[1].playedS, 120);
  assert.equal(weekTotals(s, T0 + 4 * 3600 * 1000).seconds, 210);
});

test("history drops sessions older than 90 days", () => {
  const s = fresh();
  s.history.push({ start: T0 - 100 * 86400e3, end: T0 - 100 * 86400e3, playedS: 600, items: ["oli"] });
  tick(s, "oli", 60, T0);
  refreshHome(s, T0 + GAP_MS, rng);
  assert.equal(s.history.length, 1);
  assert.equal(s.history[0].start, T0 - 60e3);
});

test("durations read like a parent would say them", () => {
  assert.equal(fmtDuration(98 * 60 + 20), "1 h 38 min");
  assert.equal(fmtDuration(47 * 60), "47 min");
});

test("version 1 data keeps its positions and finds what played last", () => {
  const s = migrateV1({
    settings: { timerMin: 30 },
    current: { oli: "e1" },
    pos: { "oli|e1": { t: 100, d: 600, at: 5 }, "encore|e9": { t: 50, d: 600, at: 9 } },
  });
  assert.equal(s.v, 2);
  assert.equal(s.lastItem, "encore");
  assert.equal(s.settings.timerMin, 30);
  assert.deepEqual(s.settings.off, []);
  assert.equal(s.pos["oli|e1"].t, 100);
});

test("a show is finished when every episode was heard to the end", () => {
  const s = fresh();
  const feed: ShowFeed = { id: "oz", title: "Oz", cover: "", kind: "book", episodes: [{ id: "a", title: "a", audio: "x", duration: 1 }] };
  assert.equal(isFinished(s, feed), false);
  s.pos[posKey("oz", "a")] = { t: 0, d: 1, done: true, at: 1 };
  assert.equal(isFinished(s, feed), true);
});

