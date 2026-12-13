import { XMLParser } from "fast-xml-parser";

export interface Episode {
  /** Stable id for saving the listening position. */
  id: string;
  title: string;
  audio: string;
  /** Seconds, from itunes:duration when the feed gives it (0 if unknown). */
  duration: number;
  image?: string;
  published?: string;
}

export interface Feed {
  title: string;
  cover?: string;
  episodes: Episode[];
}

const MAX_EPISODES = 150;
/** Items shorter than this are promos and trailers ("Retrouvez tous les épisodes sur l'appli…"), not episodes. */
const MIN_EPISODE_S = 60;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseTagValue: false,
  trimValues: true,
  processEntities: true,
  isArray: (name) => name === "item",
});

function text(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v).trim();
  if (Array.isArray(v)) return text(v[0]);
  if (typeof v === "object" && "#text" in (v as Record<string, unknown>)) {
    return text((v as Record<string, unknown>)["#text"]);
  }
  return "";
}

function attr(v: unknown, name: string): string | undefined {
  if (Array.isArray(v)) v = v[0];
  if (v && typeof v === "object") {
    const a = (v as Record<string, unknown>)["@_" + name];
    if (typeof a === "string" && a.trim()) return a.trim();
  }
  return undefined;
}

/** "1:02:03", "12:34" or "754" → seconds. */
export function parseDuration(v: unknown): number {
  const s = text(v);
  if (!s) return 0;
  const parts = s.split(":").map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return Math.round(parts.reduce((acc, n) => acc * 60 + n, 0));
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

// Old feeds (Loyal Books, some LibriVox) still say http://, which an https page can't play.
const https = (u: string | undefined) => (u ? u.replace(/^http:\/\//i, "https://") : u);

export function parseFeed(xml: string, opts: { oldestFirst?: boolean } = {}): Feed {
  const doc = parser.parse(xml);
  const channel = doc?.rss?.channel;
  if (!channel) throw new Error("Not an RSS feed");

  const cover =
    https(attr(channel["itunes:image"], "href") || text(channel.image?.url)) || undefined;

  // Serial shows play from episode 1, so take the oldest episodes, not the newest.
  const items: Record<string, unknown>[] = [...(channel.item ?? [])];
  if (opts.oldestFirst) items.reverse();
  const episodes: Episode[] = [];
  for (const it of items) {
    const audio = https(attr(it.enclosure, "url"));
    if (!audio) continue;
    const type = attr(it.enclosure, "type") ?? "";
    if (type && !type.startsWith("audio") && !/\.(mp3|m4a|aac|ogg)(\?|$)/i.test(audio)) continue;
    const duration = parseDuration(it["itunes:duration"]);
    if (duration > 0 && duration < MIN_EPISODE_S) continue;
    const title = decodeEntities(text(it["itunes:title"]) || text(it.title) || "Episode");
    episodes.push({
      id: text(it.guid) || audio,
      title,
      audio,
      duration,
      image: https(attr(it["itunes:image"], "href")),
      published: text(it.pubDate) || undefined,
    });
    if (episodes.length >= MAX_EPISODES) break;
  }

  return { title: decodeEntities(text(channel.title)), cover, episodes };
}
