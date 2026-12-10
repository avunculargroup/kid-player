"use client";

import { findItem } from "@/lib/catalogue";
import type { NowPlaying } from "./TeoApp";
import { Cover } from "./Cover";

function fmt(s: number) {
  s = Math.max(0, Math.round(s || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

export function Playing({
  now,
  playing,
  loading,
  error,
  time,
  onToggle,
  onHome,
}: {
  now: NowPlaying | null;
  playing: boolean;
  loading: boolean;
  error: string | null;
  time: { t: number; d: number };
  onToggle: () => void;
  onHome: () => void;
}) {
  const item = now ? findItem(now.itemId) : undefined;
  const pct = time.d ? Math.min(100, (time.t / time.d) * 100) : 0;
  const label = playing ? "Pause" : "Play";

  return (
    <section className="playing">
      <div className="playing-top">
        <button className="home-btn" onClick={onHome} aria-label="Back to the two pictures">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 11 12 4l8.5 7" />
            <path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5" />
          </svg>
        </button>
      </div>

      {item && now ? (
        <>
          <button className="playing-cover" onClick={onToggle} aria-label={label} style={{ opacity: playing ? 1 : 0.6 }}>
            <Cover item={item} src={now.episode.image || now.feed.cover} badge={false} />
          </button>
          <div className="titles">
            <div className="ep-title">{now.episode.title}</div>
            <div className="show-title">{item.title}</div>
          </div>
          <div className="progress">
            <div className="bar bar-thick">
              <div className="bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="times">
              <span>{fmt(time.t)}</span>
              <span>{time.d ? `-${fmt(time.d - time.t)}` : ""}</span>
            </div>
          </div>
        </>
      ) : (
        <div className="playing-cover placeholder" aria-hidden="true">
          {loading && <div className="spinner" />}
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <button className="big-btn" onClick={onToggle} aria-label={label} disabled={!now}>
        {playing ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" width="54" height="54" fill="currentColor">
            <rect x="6" y="4.5" width="4.2" height="15" rx="1.4" />
            <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" width="58" height="58" fill="currentColor">
            <path d="M8 4.8v14.4a1 1 0 0 0 1.5.86l11.2-7.2a1 1 0 0 0 0-1.72L9.5 3.94A1 1 0 0 0 8 4.8z" />
          </svg>
        )}
      </button>
    </section>
  );
}
