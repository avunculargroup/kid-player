# Teo's player

A calm audio player for a seven-year-old: two big pictures, tap one, and the story plays.
No browsing, no autoplay rabbit holes, and every story picks up exactly where he stopped.

Built with Next.js (App Router) as an installable PWA for iPhone and Android.

## What it does

- **Home:** "Bonjour Teo" and two big covers, each with a progress bar. Tap a cover and it plays from the saved spot.
- **Playing:** a home button, the cover (tap it to pause), the episode and show title, a progress bar and one big play/pause button. No skip or scrub buttons.
- **Resume:** the position of every episode and book chapter is saved on the phone (localStorage) every 5 seconds and on pause, so he can switch stories and come back.
- **Next episode:** when one ends it carries on to the next (can be turned off). Books play in chapter order; podcasts start from the newest episode he hasn't finished.
- **Bluetooth, headphones and lock screen:** play, pause, skip 15 s and next episode via the Media Session API, with the cover on the lock screen.
- **Parent setup:** press and hold "Bonjour Teo" for 2 seconds. Pick the two shows, turn "carry on to the next episode" on or off, and set "stop gently after" (off, 30 min, 1 h). The timer fades out and pauses; on iPhone it just pauses, as Safari doesn't allow volume changes.
- **Installable:** web app manifest, icons and a service worker that keeps the app, show lists and covers so it opens without wifi. Offline audio downloads come in the next step.

## The catalogue

`lib/catalogue.ts` lists 27 shows and books in French, English and Spanish. Every item is an RSS feed, including LibriVox audiobooks. To add one, add a line with its feed and cover URL.

Feeds are fetched on the server by `app/api/feed/[id]/route.ts` (podcast hosts block browser requests) and cached at the edge for 6 hours. Only catalogue feeds can be fetched, so the route isn't an open proxy. Audio streams straight from each host.

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # feed parser and resume logic
npm run build
```

Node 22.18 or newer. `npm run icons` rebuilds the icons in `public/icons` from the SVG in `scripts/make-icons.mjs`.

## Deploy

Import the repo on [vercel.com/new](https://vercel.com/new). No environment variables are needed.

## On the phone

- **iPhone:** open the site in Safari, tap Share, then "Add to Home Screen".
- **Android:** open it in Chrome, tap ⋮, then "Install app".
- Turn on Guided Access (iPhone) or App pinning (Android) before handing the phone over.
