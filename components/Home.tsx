"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CatalogueItem } from "@/lib/catalogue";
import { LANG_NAME, type Shelf } from "@/lib/shelf";
import { Cover } from "./Cover";

const HOLD_MS = 2000;

/** Where the list was scrolled to, so coming back from a story lands on the same tiles. */
let lastScrollY = 0;

export function Home({
  shelf,
  progress,
  onOpen,
  onSetup,
  onSeen,
}: {
  shelf: Shelf;
  progress: (id: string) => number;
  onOpen: (id: string) => void;
  onSetup: () => void;
  /** A tile scrolled into view: get its show ready so a tap starts straight away. */
  onSeen: (id: string) => void;
}) {
  // Parents press and hold "Bonjour Teo" for 2 seconds to open setup.
  // The bar only appears after half a second, so a quick tap shows nothing.
  const [hold, setHold] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setHold(0);
  };
  const start = () => {
    stop();
    const t0 = Date.now();
    timer.current = setInterval(() => {
      const f = (Date.now() - t0) / HOLD_MS;
      if (f >= 1) {
        stop();
        onSetup();
      } else setHold(f < 0.25 ? 0 : f);
    }, 40);
  };
  useEffect(() => stop, []);

  // Keep the scroll position between visits to home.
  useLayoutEffect(() => {
    window.scrollTo(0, lastScrollY);
    const onScroll = () => (lastScrollY = window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Warm feeds for tiles as they come on screen (not all 40-odd at once).
  const listRef = useRef<HTMLDivElement>(null);
  const seen = useRef(onSeen);
  seen.current = onSeen;
  useEffect(() => {
    const root = listRef.current;
    if (!root || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const id = (e.target as HTMLElement).dataset.id;
          if (id) seen.current(id);
          io.unobserve(e.target);
        }
      },
      { rootMargin: "200px 0px" },
    );
    root.querySelectorAll("[data-id]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [shelf]);

  const tile = (item: CatalogueItem, big = false) => {
    const pct = progress(item.id);
    return (
      <button
        key={item.id}
        data-id={item.id}
        className={`shelf-item${big ? " shelf-item-big" : ""}${pct ? "" : " is-new"}`}
        onClick={() => onOpen(item.id)}
        aria-label={`Play ${item.title}`}
      >
        <Cover item={item} badge={big} />
        <div className="bar">
          <div className="bar-fill" style={{ width: `${pct}%` }} />
        </div>
      </button>
    );
  };

  return (
    <section className="home">
      <div className="greeting-wrap">
        <button
          className="greeting"
          onPointerDown={start}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="Bonjour Teo. Parents: press and hold for two seconds to open setup"
        >
          Bonjour Teo
        </button>
        <div className="hold-track" style={{ opacity: hold > 0 ? 1 : 0 }}>
          <div className="hold-fill" style={{ width: `${hold * 100}%` }} />
        </div>
      </div>

      <div className="shelf" ref={listRef}>
        {shelf.cont && <div className="shelf-continue">{tile(shelf.cont, true)}</div>}
        {shelf.groups.map((g) => (
          <section key={g.lang} className="shelf-group" aria-label={LANG_NAME[g.lang]}>
            <h2 className="shelf-heading">{LANG_NAME[g.lang]}</h2>
            <div className="shelf-grid">{g.shows.map((c) => tile(c))}</div>
          </section>
        ))}
      </div>
    </section>
  );
}
