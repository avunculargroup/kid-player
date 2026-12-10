"use client";

import { useEffect, useRef, useState } from "react";
import type { CatalogueItem } from "@/lib/catalogue";
import { Cover } from "./Cover";

const HOLD_MS = 2000;

export function Home({
  items,
  onOpen,
  onSetup,
}: {
  items: { item: CatalogueItem; pct: number }[];
  onOpen: (id: string) => void;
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
        {items.map(({ item, pct }, i) => (
          <button key={`${item.id}-${i}`} className="home-item" onClick={() => onOpen(item.id)} aria-label={`Play ${item.title}`}>
            <Cover item={item} />
            <div className="bar">
              <div className="bar-fill" style={{ width: `${pct}%` }} />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
