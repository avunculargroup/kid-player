import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE, DEFAULT_SLOTS } from "../lib/catalogue.ts";

test("ids are unique and every item has an https feed and cover", () => {
  const ids = CATALOGUE.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of CATALOGUE) {
    assert.match(c.feed, /^https:\/\//, c.id);
    assert.match(c.cover, /^https:\/\//, c.id);
  }
  for (const id of DEFAULT_SLOTS) assert.ok(ids.includes(id));
});

test("French and English are balanced", () => {
  const n = (l: string) => CATALOGUE.filter((c) => c.lang === l).length;
  assert.equal(n("FR"), n("EN"));
});
