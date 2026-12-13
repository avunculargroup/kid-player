import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../lib/catalogue.ts";

test("ids are unique and every item has an https feed and cover", () => {
  const ids = CATALOGUE.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of CATALOGUE) {
    assert.match(c.feed, /^https:\/\//, c.id);
    assert.match(c.cover, /^https:\/\//, c.id);
  }
});

test("there is at least as much French as English", () => {
  // French was balanced with English until 13 Dec 2026, when Chris asked for 25 more French items.
  const n = (l: string) => CATALOGUE.filter((c) => c.lang === l).length;
  assert.ok(n("FR") >= n("EN"));
});
