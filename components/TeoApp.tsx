"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CATALOGUE, findItem } from "@/lib/catalogue";
import type { Episode } from "@/lib/feed";
import {
  cachedFeed,
  chooseEpisode,
  fetchFeed,
  load,
  nextEpisode,
  posKey,
  resumeAt,
  save,
  type Saved,
  type ShowFeed,
} from "@/lib/store";
import { Home } from "./Home";
import { Playing } from "./Playing";
import { Setup } from "./Setup";

type Screen = "home" | "playing" | "setup";

export interface NowPlaying {
  itemId: string;
  episode: Episode;
  feed: ShowFeed;
}

const SAVE_EVERY_S = 5;
const FADE_MS = 8000;

export function TeoApp() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const savedRef = useRef<Saved | null>(null);
  const nowRef = useRef<NowPlaying | null>(null);
  const pendingSeek = useRef<number | null>(null);
  const lastSave = useRef(0);
  const listened = useRef({ seconds: 0, lastT: 0 });
  const fading = useRef<ReturnType<typeof setInterval> | null>(null);

  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>("home");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [now, setNow] = useState<NowPlaying | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState({ t: 0, d: 0 });
  const [error, setError] = useState<string | null>(null);
  const [, setFeedsVersion] = useState(0);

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

  useEffect(() => {
    const s = load();
    savedRef.current = s;
    setSaved({ ...s });
    setReady(true);
    // Warm the two shows on the home screen so a tap starts playing at once.
    s.settings.slots.forEach((id) => fetchFeed(id).then(() => setFeedsVersion((v) => v + 1)));
  }, []);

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

      // Same story still loaded: just carry on.
      if (nowRef.current?.itemId === itemId && a.src) {
        a.play().catch(() => setPlaying(false));
        return;
      }

      const feed = cachedFeed(itemId);
      const ep = feed && chooseEpisode(s, feed);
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
        const e = f && chooseEpisode(savedRef.current!, f);
        if (!f || !e) {
          setError("This story can't load right now. Check the internet and try again.");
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
    setScreen("home");
  }, []);

  const playNext = useCallback(
    (autoplay: boolean) => {
      const np = nowRef.current;
      if (!np) return;
      const next = nextEpisode(np.feed, np.episode.id);
      if (!next) return;
      startEpisode(np.itemId, np.feed, next, autoplay);
    },
    [startEpisode],
  );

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

      // Count real listening time for the gentle-stop timer.
      const delta = t - listened.current.lastT;
      if (delta > 0 && delta < 2) listened.current.seconds += delta;
      listened.current.lastT = t;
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
      savePosition({ done: true });
      const np = nowRef.current;
      if (!np) return;
      const next = nextEpisode(np.feed, np.episode.id);
      const auto = savedRef.current?.settings.autoNext ?? true;
      if (next) {
        startEpisode(np.itemId, np.feed, next, auto);
      } else {
        setPlaying(false);
      }
    };
    const onError = () => {
      if (!a.src) return;
      setPlaying(false);
      setError("This story can't play right now. Check the internet and try again.");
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
      set("seekforward", (d) => (a.currentTime = Math.min(a.duration || Infinity, a.currentTime + (d.seekOffset || 15))));
      set("previoustrack", () => (a.currentTime = 0));
      set("nexttrack", () => playNext(true));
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
  }, [savePosition, startEpisode, playNext, gentleStop]);

  useEffect(() => {
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [playing]);

  // ---------- service worker (installable + opens offline) ----------
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // ---------- render ----------
  const homeItems = (saved?.settings.slots ?? []).map((id) => {
    const item = findItem(id) ?? CATALOGUE[0];
    let pct = 0;
    const s = saved;
    const feed = ready ? cachedFeed(id) : undefined;
    if (s && feed) {
      const ep = chooseEpisode(s, feed);
      const p = ep && s.pos[posKey(id, ep.id)];
      if (p && p.d) pct = Math.min(100, (p.t / p.d) * 100);
    }
    return { item, pct };
  });

  return (
    <main className={`app app-${screen}`}>
      <audio ref={audioRef} preload="auto" playsInline />

      {!ready ? null : screen === "home" ? (
        <Home items={homeItems} onOpen={openItem} onSetup={() => setScreen("setup")} />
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
        saved && (
          <Setup
            settings={saved.settings}
            onChange={(patch) => {
              commit((s) => {
                s.settings = { ...s.settings, ...patch };
              });
              if (patch.slots) patch.slots.forEach((id) => fetchFeed(id).then(() => setFeedsVersion((v) => v + 1)));
            }}
            onDone={() => {
              listened.current.seconds = 0;
              setScreen("home");
            }}
          />
        )
      )}
    </main>
  );
}
