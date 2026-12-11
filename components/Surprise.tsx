"use client";

import { useEffect, useRef, useState } from "react";
import type { CatalogueItem } from "@/lib/catalogue";
import { Cover } from "./Cover";

// Surprise me: a wrapped present. Tap it, it unwraps to show a cover (1.5 s),
// then a bar fills for 3 s and the story starts on its own. Tapping during those
// 3 seconds starts it straight away. No reroll: the surprise is fixed for the session.
// Design system: docs/design-system/components/SurpriseCard.

const UNWRAP_MS = 1500;
const UNWRAP_REDUCED_MS = 300;
const AUTOSTART_MS = 3000;

type Phase = "wrapped" | "unwrapping" | "counting" | "revealed";

const DOT_ROWS = [12, 38, 64, 90];
const dots = (x0: number) =>
  DOT_ROWS.flatMap((cy, r) => [0, 1, 2, 3, 4].map((i) => <circle key={`${cy}-${i}`} className="gift-dot" cx={x0 + (r % 2 ? 26 : 12) + i * 30} cy={cy} r="5" />));

function Bow({ className }: { className?: string }) {
  return (
    <g className={className}>
      <path className="gift-ribbon" d="M157 58l-12 26 8-3 5 7 4-29zM163 58l12 26-8-3-5 7-4-29z" />
      <path className="gift-ribbon" d="M160 54C146 30 120 28 122 46c2 14 22 14 38 8z" />
      <path className="gift-ribbon" d="M160 54C174 30 200 28 198 46c-2 14-22 14-38 8z" />
      <ellipse className="gift-paper" cx="139" cy="44" rx="8" ry="4.5" transform="rotate(18 139 44)" />
      <ellipse className="gift-paper" cx="181" cy="44" rx="8" ry="4.5" transform="rotate(-18 181 44)" />
      <rect className="gift-ribbon" x="151" y="45" width="18" height="17" rx="6" />
    </g>
  );
}

export function Surprise({
  item,
  revealed,
  onUnwrap,
  onPlay,
}: {
  item: CatalogueItem;
  revealed: boolean;
  /** Called from the tap itself, so the phone lets audio start 4.5 s later. */
  onUnwrap: () => void;
  onPlay: () => void;
}) {
  const [phase, setPhase] = useState<Phase>(revealed ? "revealed" : "wrapped");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  // A new session brings a new present.
  useEffect(() => {
    if (!revealed) {
      clear();
      setPhase("wrapped");
    }
  }, [item.id, revealed]);

  const play = () => {
    clear();
    setPhase("revealed");
    onPlay();
  };

  const tap = () => {
    if (phase === "wrapped") {
      onUnwrap();
      setPhase("unwrapping");
      const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      timers.current.push(
        setTimeout(() => {
          setPhase("counting");
          timers.current.push(setTimeout(play, AUTOSTART_MS));
        }, reduce ? UNWRAP_REDUCED_MS : UNWRAP_MS),
      );
    } else if (phase === "counting" || phase === "revealed") {
      play();
    }
  };

  const open = phase === "counting" || phase === "revealed";

  return (
    <div className="surprise-wrap">
      <button
        className={`surprise${phase === "unwrapping" ? " unwrapping" : ""}${open ? " revealed" : ""}`}
        onClick={tap}
        aria-label={open ? `Play ${item.title}` : "Surprise"}
      >
        {!open && (
          <div className="gift" aria-hidden="true">
            <svg viewBox="0 0 320 112" preserveAspectRatio="xMidYMid slice">
              <g className="gift-wrap">
                <g className="paper-l">
                  <rect className="gift-paper" x="0" y="0" width="161" height="112" />
                  {dots(0)}
                </g>
                <g className="paper-r">
                  <rect className="gift-paper" x="160" y="0" width="160" height="112" />
                  {dots(160)}
                </g>
                <rect className="gift-ribbon ribbon-h" x="0" y="46" width="320" height="20" />
                <rect className="gift-ribbon ribbon-v" x="149" y="0" width="22" height="112" />
                <Bow className="bow" />
              </g>
            </svg>
          </div>
        )}
        <div className="reveal" aria-hidden={!open}>
          {phase !== "wrapped" && <Cover item={item} />}
        </div>
        <svg className="bow-tag" viewBox="118 26 84 66" aria-hidden="true">
          <Bow />
        </svg>
      </button>
      <div className={`bar autostart${phase === "counting" ? " run" : ""}`} style={{ opacity: phase === "counting" ? 1 : 0 }}>
        <div className="bar-fill" />
      </div>
    </div>
  );
}
