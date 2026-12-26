# Teo's player

A calm audio player for a seven-year-old: big pictures of his shows, tap one, and the story plays for as long as the eye patch is on.
No endless feeds, no ads, no rabbit holes, and every story picks up exactly where he stopped.

Built with Next.js (App Router) as an installable PWA for iPhone and Android.

## What it does

- **Home:** "Bonjour Teo", what played last as a big tile on top, then every show a parent has left on in a scrolling two-column grid, grouped Français, English, Español. Each tile has its picture and a progress bar; tap one and it plays from where he stopped. Tiles stay in the same place so he can learn where his favourites are.
- **Sessions:** a session ends after 30 minutes with no audio playing; sessions feed the listening history.
- **Playing:** a home button, the cover (tap it to pause), the episode and show title, a progress bar and one big play/pause button. No skip: headphone and lock-screen "next" and "seek forward" are switched off. Home is the only way out.
- **Endless autoplay:** when an episode ends, the next unfinished one plays. When a show has nothing left, a related show starts: same language and kind first, not played in the last week, switching language only when nothing else fits. Finished shows come round again once there is nothing new left. A broken episode is skipped after 10 seconds.
- **Listen again:** tapping a show he has heard to the end starts it again from its first episode and plays it all the way through.
- **Resume:** the position of every episode and book chapter is saved on the phone (localStorage) every 5 seconds and on pause.
- **Parent setup:** press and hold "Bonjour Teo" for 2 seconds. Listening history (start, end and listened time per session, kept 90 days, with this week's total), an on/off switch per show for Teo's home screen, and "stop gently after" (off, 30 min, 1 h).
- **Installable:** web app manifest, icons and a service worker that keeps the app, show lists and covers so it opens without wifi. Offline audio downloads come in the next step.

## The catalogue

`lib/catalogue.ts` lists 68 shows and books in French, English and Spanish. Every item is an RSS feed, including LibriVox audiobooks. To add one, add a line with its feed and cover URL.

Feeds are fetched on the server by `app/api/feed/[id]/route.ts` (podcast hosts block browser requests) and cached at the edge for 6 hours. Only catalogue feeds can be fetched, so the route isn't an open proxy. Audio streams straight from each host.

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # feed parser, resume, sessions and picks
npm run build
```

Node 22.18 or newer. `npm run icons` rebuilds the icons in `public/icons` from the SVG in `scripts/make-icons.mjs`.

## Deploy

Import the repo on [vercel.com/new](https://vercel.com/new). No environment variables are needed.

## On the phone

- **iPhone:** open the site in Safari, tap Share, then "Add to Home Screen".
- **Android:** open it in Chrome, tap ⋮, then "Install app".
- Turn on Guided Access (iPhone) or App pinning (Android) before handing the phone over.
