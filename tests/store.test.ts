import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseEpisode, nextEpisode, resumeAt, posKey, DEFAULT_SAVED, type ShowFeed } from "../lib/store.ts";

const ep = (id: string) => ({ id, title: id, audio: `https://a/${id}.mp3`, duration: 600 });
const feed: ShowFeed = { id: "oz", title: "Oz", cover: "", kind: "book", episodes: [ep("c1"), ep("c2"), ep("c3")] };
const fresh = () => structuredClone(DEFAULT_SAVED);

test("starts at the first episode", () => {
  assert.equal(chooseEpisode(fresh(), feed)?.id, "c1");
});

test("resumes the episode he was on", () => {
  const s = fresh();
  s.current.oz = "c2";
  s.pos[posKey("oz", "c2")] = { t: 312, d: 600, at: 1 };
  assert.equal(chooseEpisode(s, feed)?.id, "c2");
  assert.equal(resumeAt(s.pos[posKey("oz", "c2")]), 310);
});

test("moves on after a finished episode", () => {
  const s = fresh();
  s.current.oz = "c2";
  s.pos[posKey("oz", "c2")] = { t: 0, d: 600, done: true, at: 1 };
  assert.equal(chooseEpisode(s, feed)?.id, "c3");
});

test("wraps to unheard earlier episodes, then the first", () => {
  const s = fresh();
  s.current.oz = "c3";
  s.pos[posKey("oz", "c3")] = { t: 0, d: 600, done: true, at: 1 };
  assert.equal(chooseEpisode(s, feed)?.id, "c1");
  for (const id of ["c1", "c2"]) s.pos[posKey("oz", id)] = { t: 0, d: 600, done: true, at: 1 };
  assert.equal(chooseEpisode(s, feed)?.id, "c1");
});

test("restarts if he was in the last seconds", () => {
  assert.equal(resumeAt({ t: 597, d: 600, at: 1 }), 0);
  assert.equal(resumeAt(undefined), 0);
});

test("next episode", () => {
  assert.equal(nextEpisode(feed, "c1")?.id, "c2");
  assert.equal(nextEpisode(feed, "c3"), undefined);
});

test("next unfinished episode skips heard ones and wraps, never repeats the current one", async () => {
  const { nextUnfinished } = await import("../lib/store.ts");
  const s = fresh();
  assert.equal(nextUnfinished(s, feed, "c1")?.id, "c2");
  s.pos[posKey("oz", "c2")] = { t: 0, d: 600, done: true, at: 1 };
  assert.equal(nextUnfinished(s, feed, "c1")?.id, "c3");
  assert.equal(nextUnfinished(s, feed, "c3")?.id, "c1");
  s.pos[posKey("oz", "c1")] = { t: 0, d: 600, done: true, at: 1 };
  assert.equal(nextUnfinished(s, feed, "c3"), undefined);
});
