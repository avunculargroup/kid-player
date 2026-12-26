"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { refreshHome, relatedShow, tick } from "@/lib/session";
import { homeShelf, showProgress } from "@/lib/shelf";
import { findItem } from "@/lib/catalogue";
import { addFrenchSeconds, findTown, frenchToPlay, initJourney, journeyOn, journeyView, legInto } from "@/lib/journey";
import type { Episode } from "@/lib/feed";
import {
  cachedFeed,
  fetchFeed,
  load,
  nextUnfinished,
  openEpisode,
  posKey,
  resumeAt,
  save,
  type Saved,
  type ShowFeed,
} from "@/lib/store";
import { Arrival } from "./Arrival";
import { Home } from "./Home";
import { MapScreen } from "./MapScreen";
import { Playing } from "./Playing";
import { Setup } from "./Setup";

type Screen = "home" | "playing" | "setup" | "map";

/** On the map, the marker drives for this long before a new town is celebrated. */
const ARRIVAL_DELAY_MS = 1600;

export interface NowPlaying {
  itemId: string;
  episode: Episode;
  feed: ShowFeed;
}

const SAVE_EVERY_S = 5;
const FADE_MS = 8000;
/** A broken episode: wait this long, then move on rather than sit silent. */
const BROKEN_WAIT_MS = 10_000;
/** After this many broken episodes in a row (no internet, most likely), stop trying. */
const MAX_BROKEN = 3;

export function TeoApp() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const savedRef = useRef<Saved | null>(null);
  const nowRef = useRef<NowPlaying | null>(null);
  const pendingSeek = useRef<number | null>(null);
  const lastSave = useRef(0);
  const listened = useRef({ seconds: 0, lastT: 0 });
  const fading = useRef<ReturnType<typeof setInterval> | null>(null);
  const broken = useRef({ count: 0, timer: null as ReturnType<typeof setTimeout> | null });

  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>("home");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [now, setNow] = useState<NowPlaying | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState({ t: 0, d: 0 });
  const [error, setError] = useState<string | null>(null);
  const [showArrival, setShowArrival] = useState(false);
  const [demo, setDemo] = useState(false);

  // ---------- saved state ----------
  const commit = useCallback((mutate: (s: Saved) => void) => {
    const s = savedRef.current;
    if (!s) return;
    mutate(s);
    save(s);
    setSaved({ ...s });
  }, []);

  const savePosition = useCallback(
    (opts: { done?: boolean } = {}) => {
      const a = audioRef.current;
      const np = nowRef.current;
      if (!a || !np || pendingSeek.current !== null) return;
      const d = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : np.episode.duration;
      commit((s) => {
        s.current[np.itemId] = np.episode.id;
        s.pos[posKey(np.itemId, np.episode.id)] = {
          t: opts.done ? 0 : a.currentTime,
          d,
          done: opts.done || undefined,
          at: Date.now(),
        };
      });
      lastSave.current = a.currentTime;
    },
    [commit],
  );

  /** Warm what played last so a tap on the big tile starts playback instantly. Other tiles warm as they scroll into view. */
  const warmHome = useCallback((s: Saved) => {
    if (s.lastItem) fetchFeed(s.lastItem);
  }, []);

  /** Home is about to show: if the last session ended 30+ minutes ago, close it and deal new cards. */
  const freshenHome = useCallback(() => {
    const s = savedRef.current;
    if (!s) return;
    if (refreshHome(s, Date.now())) {
      save(s);
      setSaved({ ...s });
      warmHome(s);
    }
  }, [warmHome]);

  useEffect(() => {
    const s = load();
    initJourney(s, Date.now());
    savedRef.current = s;
    setDemo(new URLSearchParams(window.location.search).has("journeyDemo"));
    refreshHome(s, Date.now());
    save(s);
    setSaved({ ...s });
    setReady(true);
    warmHome(s);
  }, [warmHome]);

  // ---------- Media Session (Bluetooth, headphones, lock screen) ----------
  const setMediaSession = useCallback((np: NowPlaying) => {
    if (!("mediaSession" in navigator)) return;
    const art = np.episode.image || np.feed.cover;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: np.episode.title,
      artist: np.feed.title,
      album: "Teo",
      artwork: art
        ? [
            { src: art, sizes: "512x512" },
            { src: art, sizes: "1400x1400" },
          ]
        : [],
    });
  }, []);

  // ---------- playback ----------
  const startEpisode = useCallback(
    (itemId: string, feed: ShowFeed, episode: Episode, autoplay: boolean) => {
      const a = audioRef.current;
      const s = savedRef.current;
      if (!a || !s) return;
      const np = { itemId, feed, episode };
      nowRef.current = np;
      setNow(np);
      setError(null);
      const p = s.pos[posKey(itemId, episode.id)];
      const at = resumeAt(p);
      pendingSeek.current = at > 0 ? at : null;
      setTime({ t: at, d: p?.d || episode.duration });
      a.src = episode.audio;
      commit((st) => {
        st.current[itemId] = episode.id;
      });
      setMediaSession(np);
      // Last episode he hasn't heard: get the next show ready so autoplay doesn't wait on the network.
      if (!nextUnfinished(s, feed, episode.id)) {
        const rel = relatedShow(s, itemId, Date.now());
        if (rel) fetchFeed(rel.id);
      }
      if (autoplay) {
        // Must be called straight from the tap on iPhone, so no awaits before this.
        a.play().catch(() => setPlaying(false));
      }
    },
    [commit, setMediaSession],
  );

  const openItem = useCallback(
    (itemId: string) => {
      const a = audioRef.current;
      const s = savedRef.current;
      if (!a || !s) return;
      setScreen("playing");

      // Same story still loaded: just carry on. If it played to its end, choose afresh below.
      if (nowRef.current?.itemId === itemId && a.src && !a.ended) {
        a.play().catch(() => setPlaying(false));
        return;
      }

      const feed = cachedFeed(itemId);
      const ep = feed && openEpisode(s, feed);
      if (feed && ep) {
        startEpisode(itemId, feed, ep, true);
        // Refresh quietly in the background for next time.
        fetchFeed(itemId);
        return;
      }

      // Not cached yet: fetch, then start (the big play button works if the phone blocks autoplay).
      a.pause();
      nowRef.current = null;
      setNow(null);
      setLoading(true);
      fetchFeed(itemId, true).then((f) => {
        setLoading(false);
        const e = f && openEpisode(savedRef.current!, f);
        if (!f || !e) {
          setError("Pas de connexion. On réessaie…");
          return;
        }
        startEpisode(itemId, f, e, true);
      });
    },
    [startEpisode],
  );

  const toggle = useCallback(() => {
    const a = audioRef.current;
    if (!a || !nowRef.current) return;
    if (a.paused) a.play().catch(() => setPlaying(false));
    else a.pause();
  }, []);

  const goHome = useCallback(() => {
    audioRef.current?.pause();
    if (broken.current.timer) clearTimeout(broken.current.timer);
    freshenHome();
    setScreen("home");
  }, [freshenHome]);

  /**
   * Keep going with no input: the next episode he hasn't heard, and when the show has nothing left,
   * a related show. This is the only way the app moves on; Teo has no skip.
   */
  const carryOn = useCallback(() => {
    const np = nowRef.current;
    const s = savedRef.current;
    if (!np || !s) return;
    const next = nextUnfinished(s, np.feed, np.episode.id);
    if (next) {
      startEpisode(np.itemId, np.feed, next, true);
      return;
    }
    commit((st) => {
      st.finished[np.itemId] = Date.now();
    });
    const rel = relatedShow(s, np.itemId, Date.now());
    if (!rel) {
      setPlaying(false);
      return;
    }
    const begin = (f?: ShowFeed) => {
      const e = f && openEpisode(savedRef.current!, f);
      if (f && e) startEpisode(rel.id, f, e, true);
      else setPlaying(false);
    };
    const cached = cachedFeed(rel.id);
    if (cached) begin(cached);
    else fetchFeed(rel.id, true).then(begin);
  }, [commit, startEpisode]);

  // ---------- "stop gently" timer ----------
  const gentleStop = useCallback(() => {
    const a = audioRef.current;
    if (!a || fading.current) return;
    const startVol = a.volume;
    const t0 = Date.now();
    fading.current = setInterval(() => {
      const f = (Date.now() - t0) / FADE_MS;
      if (f >= 1) {
        clearInterval(fading.current!);
        fading.current = null;
        a.pause();
        a.volume = startVol;
        listened.current.seconds = 0;
      } else {
        a.volume = Math.max(0, startVol * (1 - f)); // iPhone ignores volume, so it just pauses at the end
      }
    }, 200);
  }, []);

  // ---------- audio element events ----------
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;

    const onMeta = () => {
      if (pendingSeek.current !== null) {
        const target = Math.min(pendingSeek.current, Math.max(0, (a.duration || Infinity) - 5));
        try {
          a.currentTime = target;
        } catch {
          /* seek later on 'playing' */
        }
      }
      setTime({ t: a.currentTime, d: a.duration || 0 });
    };
    const onPlaying = () => {
      // Some phones ignore a seek before playback starts; make sure we landed.
      if (pendingSeek.current !== null) {
        if (Math.abs(a.currentTime - pendingSeek.current) > 3) a.currentTime = pendingSeek.current;
        pendingSeek.current = null;
      }
      listened.current.lastT = a.currentTime;
      if (!a.muted) broken.current.count = 0;
      setPlaying(true);
    };
    const onPause = () => {
      setPlaying(false);
      savePosition();
    };
    const onTime = () => {
      const t = a.currentTime;
      const d = Number.isFinite(a.duration) ? a.duration : 0;
      setTime({ t, d });
      if (pendingSeek.current !== null) return;
      if (Math.abs(t - lastSave.current) >= SAVE_EVERY_S) savePosition();

      // Count real listening time, for the session history and the gentle-stop timer.
      const delta = t - listened.current.lastT;
      listened.current.lastT = t;
      if (delta > 0 && delta < 2 && !a.muted && !a.paused && nowRef.current) {
        listened.current.seconds += delta;
        const s = savedRef.current;
        if (s) {
          tick(s, nowRef.current.itemId, delta, Date.now());
          // French minutes drive Teo round the map. A new town is saved now and celebrated on his next visit home.
          if (addFrenchSeconds(s, nowRef.current.itemId, delta).length) {
            save(s);
            setSaved({ ...s });
          }
        }
      }
      const limit = (savedRef.current?.settings.timerMin ?? 0) * 60;
      if (limit && listened.current.seconds >= limit && !a.paused) gentleStop();

      if ("mediaSession" in navigator && d && navigator.mediaSession.setPositionState) {
        try {
          navigator.mediaSession.setPositionState({ duration: d, position: Math.min(t, d), playbackRate: 1 });
        } catch {
          /* ignore */
        }
      }
    };
    const onEnded = () => {
      if (!nowRef.current) return;
      savePosition({ done: true });
      carryOn();
    };
    const onError = () => {
      if (!a.src || !nowRef.current) return;
      setPlaying(false);
      setError("Pas de connexion. On réessaie…");
      // Move on after 10 seconds rather than sit silent, unless several in a row have failed.
      const b = broken.current;
      if (b.timer) clearTimeout(b.timer);
      if (b.count >= MAX_BROKEN) return;
      b.count += 1;
      b.timer = setTimeout(() => {
        b.timer = null;
        carryOn();
      }, BROKEN_WAIT_MS);
    };

    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("playing", onPlaying);
    a.addEventListener("pause", onPause);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnded);
    a.addEventListener("error", onError);

    const onHide = () => {
      if (document.visibilityState === "hidden") savePosition();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", () => savePosition());

    if ("mediaSession" in navigator) {
      const ms = navigator.mediaSession;
      const set = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
        try {
          ms.setActionHandler(action, fn);
        } catch {
          /* action not supported on this phone */
        }
      };
      set("play", () => a.play().catch(() => {}));
      set("pause", () => a.pause());
      set("stop", () => a.pause());
      set("seekbackward", (d) => (a.currentTime = Math.max(0, a.currentTime - (d.seekOffset || 15))));
      set("previoustrack", () => (a.currentTime = 0));
      // No skip: headphone and lock-screen "next" and "seek forward" do nothing.
      set("seekforward", null);
      set("nexttrack", null);
    }

    return () => {
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("playing", onPlaying);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnded);
      a.removeEventListener("error", onError);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [savePosition, carryOn, gentleStop]);

  // Coming back to the phone after a while: home may need new cards.
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState === "visible" && screen === "home") freshenHome();
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [screen, freshenHome]);

  useEffect(() => {
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [playing]);

  // ---------- service worker (installable + opens offline) ----------
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // ---------- French map adventure ----------
  const pendingTown = saved && journeyOn(saved) ? saved.journey?.pending[0] : undefined;
  useEffect(() => {
    setShowArrival(false);
    if (!pendingTown || (screen !== "home" && screen !== "map")) return;
    const t = setTimeout(() => setShowArrival(true), screen === "map" ? ARRIVAL_DELAY_MS : 0);
    return () => clearTimeout(t);
  }, [pendingTown, screen]);

  const celebrated = useCallback(() => {
    commit((s) => {
      s.journey?.pending.shift();
    });
  }, [commit]);

  const listenFrench = useCallback(() => {
    const s = savedRef.current;
    const id = s && frenchToPlay(s);
    if (id) openItem(id);
  }, [openItem]);

  const view = saved && journeyOn(saved) ? journeyView(saved) : undefined;
  const arrival = (() => {
    if (!showArrival || !saved || !pendingTown || !view) return null;
    const town = findTown(pendingTown);
    const item = town && findItem(town.show);
    const leg = town && legInto(saved, town.id);
    if (!town || !item || !leg) return null;
    return (
      <Arrival
        town={town}
        item={item}
        from={leg.from}
        legKm={leg.km}
        openCount={view.openCount}
        townCount={view.towns.length}
        totalKm={view.km}
        onListen={() => {
          celebrated();
          openItem(item.id);
        }}
        onMap={() => {
          celebrated();
          setScreen("map");
        }}
      />
    );
  })();

  // ---------- render ----------
  return (
    <main className={`app app-${screen}`}>
      <audio ref={audioRef} preload="auto" playsInline />

      {!ready || !saved ? null : screen === "home" ? (
        <Home
          shelf={homeShelf(saved)}
          progress={(id) => showProgress(saved, id)}
          onOpen={openItem}
          onSetup={() => setScreen("setup")}
          onSeen={(id) => fetchFeed(id)}
          journey={view}
          onMap={() => setScreen("map")}
        />
      ) : screen === "map" && view ? (
        <MapScreen
          view={view}
          onHome={() => {
            freshenHome();
            setScreen("home");
          }}
          onListen={listenFrench}
          onOpenShow={openItem}
          demo={
            demo
              ? () => {
                  const id = savedRef.current && frenchToPlay(savedRef.current);
                  if (id) commit((s) => void addFrenchSeconds(s, id, 600));
                }
              : undefined
          }
        />
      ) : screen === "playing" ? (
        <Playing
          now={now}
          playing={playing}
          loading={loading}
          error={error}
          time={time}
          onToggle={toggle}
          onHome={goHome}
        />
      ) : (
        <Setup
          saved={saved}
          onChange={(patch) => {
            commit((s) => {
              s.settings = { ...s.settings, ...patch };
            });
          }}
          onDone={() => {
            listened.current.seconds = 0;
            // A show switched off may be on a card: deal again only if so.
            const s = savedRef.current;
            if (s?.cards && [s.cards.newPick, s.cards.surprise].some((id) => s.settings.off.includes(id))) {
              s.cards = undefined;
            }
            freshenHome();
            setScreen("home");
          }}
        />
      )}
      {arrival}
    </main>
  );
}
