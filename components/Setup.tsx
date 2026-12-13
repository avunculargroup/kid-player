"use client";

import { CATALOGUE, type Lang } from "@/lib/catalogue";
import { GAP_MS, allSessions, fmtDuration, weekTotals } from "@/lib/session";
import type { Saved, Session, Settings, TimerMin } from "@/lib/store";
import { Cover } from "./Cover";
import { journeyView } from "@/lib/journey";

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
/** The meter under each session is drawn against the patch target. */
const PATCH_S = 2 * 3600;
const ROWS_SHOWN = 30;

const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const clock = (ms: number) =>
  new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).replace(/\s?([AP])M$/i, (_, x: string) => ` ${x.toLowerCase()}m`);

function HistoryRow({ x, live }: { x: Session; live: boolean }) {
  const names = [...new Set(x.items)].map((id) => CATALOGUE.find((c) => c.id === id)?.title ?? id);
  return (
    <div className="row">
      <div className="when">
        {day(x.start)}
        <small>
          {clock(x.start)} – {live ? <span className="live">Now</span> : clock(x.end)}
        </small>
      </div>
      <div className="mins">{fmtDuration(x.playedS)}</div>
      <div className="shows">{names.join(", ")}</div>
      <div className="meter" aria-hidden="true">
        <i style={{ width: `${Math.min(100, (x.playedS / PATCH_S) * 100)}%` }} />
      </div>
    </div>
  );
}

function Toggle({ on, onClick, label, disabled }: { on: boolean; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button className={`toggle ${on ? "on" : ""}`} onClick={onClick} aria-pressed={on} aria-label={label} disabled={disabled}>
      <span />
    </button>
  );
}

export function Setup({
  saved,
  onChange,
  onDone,
}: {
  saved: Saved;
  onChange: (patch: Partial<Settings>) => void;
  onDone: () => void;
}) {
  const { settings } = saved;
  const timerIdx = Math.max(0, TIMERS.findIndex((t) => t.v === settings.timerMin));
  const now = Date.now();
  const sessions = allSessions(saved);
  const week = weekTotals(saved, now);
  const isLive = (x: Session) => x === saved.open && now - x.end < GAP_MS;
  const trip = journeyView(saved);
  const toggleShow = (id: string) =>
    onChange({ off: settings.off.includes(id) ? settings.off.filter((x) => x !== id) : [...settings.off, id] });

  return (
    <section className="setup">
      <header className="setup-head">
        <h1>Parent setup</h1>
        <button className="done" onClick={onDone}>
          Done
        </button>
      </header>

      <h2>Listening</h2>
      <p className="total">
        This week: {fmtDuration(week.seconds)}
        <small>
          over {week.sessions} session{week.sessions === 1 ? "" : "s"}
        </small>
      </p>
      {sessions.length ? (
        <div className="history">
          {sessions.slice(0, ROWS_SHOWN).map((x) => (
            <HistoryRow key={x.start} x={x} live={isLive(x)} />
          ))}
        </div>
      ) : (
        <p className="empty">Sessions appear here once Teo has listened.</p>
      )}

      <h2>Shows on Teo&apos;s home screen</h2>
      {LANGS.map(({ lang, name }) => (
        <div key={lang} className="lib-group">
          <h3>{name}</h3>
          <div className="library">
            {CATALOGUE.filter((c) => c.lang === lang).map((it) => {
              const on = !settings.off.includes(it.id);
              return (
                <button
                  key={it.id}
                  className={`show-toggle${on ? "" : " off"}`}
                  onClick={() => toggleShow(it.id)}
                  aria-pressed={on}
                  aria-label={`${it.title}: ${on ? "can appear on Teo's home screen" : "hidden from Teo"}`}
                >
                  <Cover item={it} size="small" badge={false} />
                  <span className="name">
                    <i className="on-dot" aria-hidden="true" />
                    {it.title}
                  </span>
                  <span className="state">{on ? "On" : "Off"}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="settings-card">
        <div className="row">
          <span>
            Voyage en France
            <small>
              {settings.journey
                ? `French minutes move Teo round a map; each town unlocks a French show.${trip ? ` ${trip.km.toLocaleString("en-GB")} km, ${trip.openCount} of ${trip.towns.length} towns so far.` : ""}`
                : "Off: every show is on the home screen. His km and towns are kept."}
            </small>
          </span>
          <Toggle on={settings.journey} label="Voyage en France" onClick={() => onChange({ journey: !settings.journey })} />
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
        <p>Where Teo stopped in every story, and his listening history, are saved on this phone only.</p>
      </div>
    </section>
  );
}
