"use client";

import { useEffect, useRef, useState } from "react";
import type { CatalogueItem } from "@/lib/catalogue";
import { Cover } from "./Cover";
import { Surprise } from "./Surprise";

export interface HomeCards {
  /** Top: what he was listening to (or, on the very first day, a second new pick). */
  cont: { item: CatalogueItem; pct: number; isNew: boolean };
  /** Middle: one show he isn't in the middle of. */
  newPick: { item: CatalogueItem; heard: boolean };
  surprise: { item: CatalogueItem; revealed: boolean };
}

const HOLD_MS = 2000;

export function Home({
  cards,
  onOpen,
  onUnwrap,
  onSetup,
}: {
  cards: HomeCards;
  onOpen: (id: string) => void;
  onUnwrap: (id: string) => void;
  onSetup: () => void;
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

      <div className="home-covers">
        <button
          className={`home-item${cards.cont.isNew ? " is-new" : ""}`}
          onClick={() => onOpen(cards.cont.item.id)}
          aria-label={`Play ${cards.cont.item.title}`}
        >
          <Cover item={cards.cont.item} />
          <div className="bar">
            <div className="bar-fill" style={{ width: `${cards.cont.pct}%` }} />
          </div>
        </button>
        <button
          className={`home-item${cards.newPick.heard ? "" : " is-new"}`}
          onClick={() => onOpen(cards.newPick.item.id)}
          aria-label={`Play ${cards.newPick.item.title}`}
        >
          <Cover item={cards.newPick.item} />
          <div className="bar">
            <div className="bar-fill" style={{ width: cards.newPick.heard ? "100%" : "0%" }} />
          </div>
        </button>
        <Surprise
          item={cards.surprise.item}
          revealed={cards.surprise.revealed}
          onUnwrap={() => onUnwrap(cards.surprise.item.id)}
          onPlay={() => onOpen(cards.surprise.item.id)}
        />
      </div>
    </section>
  );
}
