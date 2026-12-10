"use client";

import { useState } from "react";
import { CATALOGUE, findItem, type Lang } from "@/lib/catalogue";
import type { Settings, TimerMin } from "@/lib/store";
import { Cover } from "./Cover";

const TIMERS: { v: TimerMin; label: string }[] = [
  { v: 0, label: "Off" },
  { v: 30, label: "30 min" },
  { v: 60, label: "1 h" },
];
const LANGS: { lang: Lang; name: string }[] = [
  { lang: "FR", name: "Français" },
  { lang: "EN", name: "English" },
  { lang: "ES", name: "Español" },
];

function Toggle({ on, onClick, label, disabled }: { on: boolean; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button className={`toggle ${on ? "on" : ""}`} onClick={onClick} aria-pressed={on} aria-label={label} disabled={disabled}>
      <span />
    </button>
  );
}

export function Setup({
  settings,
  onChange,
  onDone,
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onDone: () => void;
}) {
  const [active, setActive] = useState<0 | 1>(0);
  const spot = active === 0 ? "top" : "bottom";
  const timerIdx = Math.max(0, TIMERS.findIndex((t) => t.v === settings.timerMin));

  return (
    <section className="setup">
      <header className="setup-head">
        <h1>Parent setup</h1>
        <button className="done" onClick={onDone}>
          Done
        </button>
      </header>

      <h2>Teo&apos;s two pictures</h2>
      <div className="slots">
        {settings.slots.map((id, i) => {
          const item = findItem(id) ?? CATALOGUE[0];
          return (
            <button
              key={i}
              className={`slot ${active === i ? "active" : ""}`}
              onClick={() => setActive(i as 0 | 1)}
              aria-pressed={active === i}
              aria-label={`${i === 0 ? "Top" : "Bottom"} picture: ${item.title}`}
            >
              <Cover item={item} size="small" />
              <span>{i === 0 ? "Top" : "Bottom"}</span>
            </button>
          );
        })}
      </div>

      <h2>Tap a show for the {spot} spot</h2>
      {LANGS.map(({ lang, name }) => (
        <div key={lang} className="lib-group">
          <h3>{name}</h3>
          <div className="library">
            {CATALOGUE.filter((c) => c.lang === lang).map((it) => {
              const inSlot = settings.slots.includes(it.id);
              return (
                <button
                  key={it.id}
                  className={`lib-item ${inSlot ? "in-slot" : ""}`}
                  onClick={() => {
                    const slots = [...settings.slots] as [string, string];
                    slots[active] = it.id;
                    onChange({ slots });
                  }}
                  aria-label={`Put ${it.title} in the ${spot} spot`}
                >
                  <Cover item={it} size="small" badge={false} />
                  <span>{it.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="settings-card">
        <div className="row">
          <span>Carry on to the next episode</span>
          <Toggle on={settings.autoNext} label="Carry on to the next episode" onClick={() => onChange({ autoNext: !settings.autoNext })} />
        </div>
        <div className="row">
          <span>Stop gently after</span>
          <button className="chip" onClick={() => onChange({ timerMin: TIMERS[(timerIdx + 1) % TIMERS.length].v })}>
            {TIMERS[timerIdx].label}
          </button>
        </div>
        <div className="row">
          <span>
            Keep the next 3 episodes offline
            <small>Coming in the next update</small>
          </span>
          <Toggle on={false} label="Keep episodes offline (coming soon)" onClick={() => {}} disabled />
        </div>
      </div>

      <div className="tips">
        <p>
          <strong>Put it on the home screen.</strong> iPhone: open in Safari, tap Share, then &ldquo;Add to Home Screen&rdquo;. Android: open in Chrome, tap ⋮,
          then &ldquo;Install app&rdquo;.
        </p>
        <p>
          <strong>Lock him in.</strong> Pin the app before handing over the phone (Guided Access on iPhone, App pinning on Android) so Teo can&apos;t wander out
          of it.
        </p>
        <p>Where Teo stopped in every story is saved on this phone only.</p>
      </div>
    </section>
  );
}
