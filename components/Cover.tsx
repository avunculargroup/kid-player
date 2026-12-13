"use client";

import { useState } from "react";
import type { CatalogueItem } from "@/lib/catalogue";

// Fallback colours (tokens cover-tint-1..8), picked from the id so each show keeps its own.
const TINT_COUNT = 8;
// Tints 1 and 5 are light: their title takes dark ink instead of white.
const LIGHT_TINTS = new Set([1, 5]);

/** The fallback colour token (1 to 8) for a show, picked from its id so it never changes. */
export const tintOf = (id: string) => ([...id].reduce((a, c) => a + c.charCodeAt(0), 0) % TINT_COUNT) + 1;

export function Cover({
  item,
  src,
  size = "big",
  badge = true,
}: {
  item: CatalogueItem;
  src?: string;
  size?: "big" | "small";
  badge?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const url = src || item.cover;
  const tint = tintOf(item.id);

  return (
    <div className={`cover cover-${size}`} style={{ background: `var(--cover-tint-${tint})` }}>
      {!failed && url ? (
        // Plain <img>: covers come from many podcast hosts, no need to proxy them.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" draggable={false} onError={() => setFailed(true)} />
      ) : (
        <span className={`cover-fallback${LIGHT_TINTS.has(tint) ? " on-light" : ""}`}>{item.title}</span>
      )}
      {badge && <span className="cover-badge">{item.lang}</span>}
    </div>
  );
}
