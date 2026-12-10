"use client";

import { useState } from "react";
import type { CatalogueItem } from "@/lib/catalogue";

// Warm fallback colours, picked from the id so each show keeps its own.
const TINTS = ["#F2B84B", "#3E8E8F", "#B9483A", "#5E50A8", "#E07A5F", "#2F6F9E", "#3F8A52", "#8A6A35"];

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
  const tint = TINTS[[...item.id].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

  return (
    <div className={`cover cover-${size}`} style={{ background: tint }}>
      {!failed && url ? (
        // Plain <img>: covers come from many podcast hosts, no need to proxy them.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" draggable={false} onError={() => setFailed(true)} />
      ) : (
        <span className="cover-fallback">{item.title}</span>
      )}
      {badge && <span className="cover-badge">{item.lang}</span>}
    </div>
  );
}
