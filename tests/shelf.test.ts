import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SAVED, posKey } from "../lib/store.ts";
import { homeShelf, showProgress } from "../lib/shelf.ts";
import { CATALOGUE } from "../lib/catalogue.ts";

const fresh = () => structuredClone(DEFAULT_SAVED);

test("every show is on the shelf, grouped French, English, Spanish", () => {
  const shelf = homeShelf(fresh());
  assert.deepEqual(shelf.groups.map((g) => g.lang), ["FR", "EN", "ES"]);
  const ids = shelf.groups.flatMap((g) => g.shows.map((c) => c.id));
  assert.equal(ids.length, CATALOGUE.length);
  assert.equal(new Set(ids).size, CATALOGUE.length);
  assert.equal(shelf.cont, undefined);
});

test("shows a parent switched off are left out, and so is their continue card", () => {
  const s = fresh();
  s.settings.off = ["oli", "bestioles"];
  s.lastItem = "oli";
  const shelf = homeShelf(s);
  const ids = shelf.groups.flatMap((g) => g.shows.map((c) => c.id));
  assert.ok(!ids.includes("oli") && !ids.includes("bestioles"));
  assert.equal(shelf.cont, undefined);
});

test("what played last goes on top", () => {
  const s = fresh();
  s.lastItem = "bestioles";
  assert.equal(homeShelf(s).cont?.id, "bestioles");
});

test("a language with no shows switched on has no heading", () => {
  const s = fresh();
  s.settings.off = CATALOGUE.filter((c) => c.lang === "ES").map((c) => c.id);
  assert.deepEqual(homeShelf(s).groups.map((g) => g.lang), ["FR", "EN"]);
});

test("progress comes from the show's current episode", () => {
  const s = fresh();
  assert.equal(showProgress(s, "oli"), 0);
  s.current.oli = "ep1";
  s.pos[posKey("oli", "ep1")] = { t: 300, d: 600, at: 1 };
  assert.equal(showProgress(s, "oli"), 50);
  s.pos[posKey("oli", "ep1")] = { t: 0, d: 600, done: true, at: 2 };
  assert.equal(showProgress(s, "oli"), 0);
});
