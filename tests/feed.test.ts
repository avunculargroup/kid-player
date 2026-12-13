import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFeed, parseDuration } from "../lib/feed.ts";

const xml = `<?xml version="1.0"?>
<rss xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"><channel>
<title>Une histoire et&#8230; Oli</title>
<itunes:image href="https://img/show.jpg"/>
<item><title><![CDATA[Le loup & la lune]]></title><guid isPermaLink="false">ep-2</guid>
<enclosure url="https://a/2.m4a" type="audio/x-m4a" length="1"/><itunes:duration>12:34</itunes:duration>
<itunes:image href="https://img/ep2.jpg"/></item>
<item><title>Chapter 1</title><enclosure url="https://a/1.mp3" type="audio/mpeg"/><itunes:duration>754</itunes:duration></item>
<item><title>No audio</title></item>
</channel></rss>`;

test("parses show, episodes, durations and images", () => {
  const f = parseFeed(xml);
  assert.equal(f.title, "Une histoire et… Oli");
  assert.equal(f.cover, "https://img/show.jpg");
  assert.equal(f.episodes.length, 2);
  assert.deepEqual(f.episodes[0], { id: "ep-2", title: "Le loup & la lune", audio: "https://a/2.m4a", duration: 754, image: "https://img/ep2.jpg", published: undefined });
  assert.equal(f.episodes[1].id, "https://a/1.mp3"); // no guid: falls back to the audio URL
});

test("parses durations", () => {
  assert.equal(parseDuration("1:02:03"), 3723);
  assert.equal(parseDuration("45"), 45);
  assert.equal(parseDuration(""), 0);
  assert.equal(parseDuration("abc"), 0);
});

test("rejects non-RSS", () => {
  assert.throws(() => parseFeed("<html></html>"));
});

test("upgrades http audio and plays serials from episode 1", () => {
  const f = parseFeed(xml.replace("https://a/1.mp3", "http://a/1.mp3"), { oldestFirst: true });
  assert.equal(f.episodes[0].audio, "https://a/1.mp3");
  assert.equal(f.episodes[1].id, "ep-2");
});

test("skips promo clips and trailers under a minute", () => {
  const promo = `<item><title>Retrouvez tous les épisodes sur l'appli Radio France</title>
<enclosure url="https://a/promo.mp3" type="audio/mpeg"/><itunes:duration>00:00:12</itunes:duration></item>`;
  const f = parseFeed(xml.replace("<item><title>No audio", promo + "<item><title>No audio"));
  assert.deepEqual(f.episodes.map((e) => e.id), ["ep-2", "https://a/1.mp3"]);
});
