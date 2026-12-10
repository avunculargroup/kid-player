import { NextResponse } from "next/server";
import { findItem } from "@/lib/catalogue";
import { parseFeed } from "@/lib/feed";

// Fetches a catalogue feed on the server (podcast hosts don't allow CORS),
// trims it to what the player needs, and lets Vercel's CDN cache it for 6 hours.
// Only feeds in the catalogue can be fetched, so this isn't an open proxy.

const SIX_HOURS = 60 * 60 * 6;

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const item = findItem(id);
  if (!item) return NextResponse.json({ error: "Unknown show" }, { status: 404 });

  try {
    const res = await fetch(item.feed, {
      headers: { "User-Agent": "TeoPlayer/1.0 (family podcast player)", Accept: "application/rss+xml, application/xml, text/xml, */*" },
      next: { revalidate: SIX_HOURS },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Feed returned ${res.status}`);
    const feed = parseFeed(await res.text());

    // Books are chapters in order; podcasts come newest first. The player
    // treats the list as play order, so keep both as the feed gives them.
    return NextResponse.json(
      { id: item.id, title: item.title, cover: item.cover || feed.cover, kind: item.kind, episodes: feed.episodes },
      { headers: { "Cache-Control": `public, s-maxage=${SIX_HOURS}, stale-while-revalidate=${SIX_HOURS * 4}` } },
    );
  } catch (err) {
    return NextResponse.json(
      { error: "Could not load this show right now", detail: String(err) },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
