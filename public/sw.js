// Teo's player service worker.
// Keeps the app shell, show lists and cover pictures so the app opens without wifi.
// Audio is streamed from each podcast host; offline audio comes in a later update.

const VERSION = "teo-v1";
const SHELL = `${VERSION}-shell`;
const DATA = `${VERSION}-data`;
const IMAGES = `${VERSION}-images`;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(["/", "/manifest.webmanifest"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
    return hit || (req.mode === "navigate" ? cache.match("/") : Response.error());
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok || res.type === "opaque") cache.put(req, res.clone());
    return res;
  } catch {
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never touch audio: browsers need range requests straight from the host.
  if (req.destination === "audio" || /\.(mp3|m4a|aac|ogg)(\?|$)/i.test(url.pathname)) return;

  if (req.mode === "navigate") return event.respondWith(networkFirst(req, SHELL));
  if (url.origin === location.origin && url.pathname.startsWith("/api/feed/")) return event.respondWith(networkFirst(req, DATA));
  if (url.origin === location.origin && url.pathname.startsWith("/_next/static/")) return event.respondWith(cacheFirst(req, SHELL));
  if (req.destination === "image") return event.respondWith(cacheFirst(req, IMAGES));
});
