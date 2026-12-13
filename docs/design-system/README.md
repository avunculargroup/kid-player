# Teo player design system

> Mirror of the live design system page: https://claude.ai/artifact/W7c69X9RmGkqZtpPZGWSgM. Open any `components/<Name>/preview.html` in a browser to see it (they load `tokens.css` and `components/bundle.css`). The app itself reads its tokens from `app/globals.css`, which uses the same names; change both together.

Teo is 7. For up to two hours a day he wears an eye patch, and this app is what he listens to while he does: French, English and Spanish stories and podcasts on a parent's phone, through Bluetooth headphones, often while walking around the house. The phone is a remote, not a screen to look at.

Everything here serves one sentence: **one tap, then nothing to manage.**

## Who it is for

| Who | When they touch it | What they need |
| --- | --- | --- |
| Teo, patch on | Once per session, maybe twice | Three big pictures, one tap, and the story plays for as long as the patch is on |
| Parent putting the patch on | Seconds | Start it and walk away |
| Parent checking later | A minute in setup | How long he listened today and this week |

## Principles

1. **Choose, then listen.** Home is a scroll of every show he can play: the last one big at the top, then a grid by language. After the tap, the only controls are home and play/pause. No skip, seek, next or "up next". Autoplay carries on to the next episode, then a related show.
2. **Pictures, not words.** Teo reads a little, in three languages. Covers carry the meaning; the only words on his screens are "Bonjour Teo" and the FR / EN / ES badge. Labels live in `aria-label`, not on screen.
3. **Calm by default.** One warm colour (`accent`) on night blue (`surface`). Motion only explains a change (a press, a reveal, time passing) and is never used to attract a tap: no idle animation, shimmer, confetti, sound effects, streaks, stars or rewards.
4. **Big and forgiving.** Covers are as big as the screen allows (`cover-home-max`). Nothing Teo can tap is smaller than `target-kid` (64px); the play button is `play-button` (120px). No drag, scrub, swipe or long-press on his screens. Tapping the cover does the same as the play button, so a near miss still works.
5. **Designed for one eye.** With a patch on, depth perception is weaker and the uncovered eye tires. So: high contrast (ink 15:1 on surface), flat shapes that read by size and lightness rather than subtle shadows or 3D, nothing that flashes or moves fast, and a dark surface that doesn't glare.
6. **Where you are, without asking.** An orange progress bar means "you've been here". Continue is always the top card. Within a session home never changes, so coming back always looks the same.
7. **One calm game: the French map.** Minutes of French move a marker round a map of France (10 km a minute), and each town unlocks a French show. Numbers only go up: no streaks, timers, scores that fall or daily targets. Arrivals are celebrated once, on his next visit home, never over a story. A parent can switch it off in setup. Components: journey card (home), map screen, arrival screen, locked tile.
8. **Grown-ups behind a quiet door.** Setup opens with a 2-second hold on "Bonjour Teo" (`dur-hold`), with no gear or lock icon. Inside, the theme switches to `paper`, so a parent can tell at a glance which side of the door they are on.

## Visual foundations

**Two themes, two audiences.** `night` is everything Teo sees. `paper` is parent setup: warm off-white, dark ink, more information per screen. Components belong to one side; don't mix them.

**Colour.** `surface` night blue, `surface-raised` one step up, `track` for the empty part of bars and hairlines. Text is `ink`, `ink-muted` for secondary lines, `ink-dim` for the greeting. `accent` (#ffb347) is the only warm colour on Teo's screens: progress, the play button, focus rings and the Surprise present. On paper, use `accent-strong` (#d9622b) for outlines and meters, because plain accent is too light there. `positive` green is only for switches that are on. Fallback covers draw from `cover-tint-1` to `cover-tint-8`.

**Type.** One family, Nunito (rounded, friendly, clear at a distance), weights 600 to 900, loaded from Google Fonts in `app/layout.tsx`. Kid styles are big and heavy (`greeting`, `episode-title` 22px/800). Parent styles are smaller and denser (`row-label` 15px, `section-label` 13px uppercase). Numbers that change (times, minutes) use tabular numerals.

**Shape.** Soft, toy-like corners: `radius-lg` (28px) on big covers and the Surprise card, `radius-md` (16px) on small covers and cards in setup, `radius-pill` on bars, badges, chips and switches, and full circles for the home and play buttons.

**Depth.** `shadow-cover` lifts pictures off the night background. `shadow-play` is a warm glow under the play button and the only glow in the app. Nothing else casts a shadow.

**Spacing.** A 4px scale, `space-1` to `space-12`. Kid screens use `space-6` side padding and `space-7` between cards; setup uses `space-5` padding.

**Motion.** Durations and easings are tokens (`dur-*`, `ease-*`). Presses squash a little (0.97 for cards over `dur-press-card`, 0.95 for the play button over `dur-press`). Bars move linearly over `dur-progress`. The Surprise unwrap (`dur-unwrap`, 1.5 s) is the only choreographed moment and has the app's one overshoot (`ease-pop`). Under `prefers-reduced-motion`, it becomes a 300ms crossfade and presses don't scale.

## Iconography

Three icons, all 24×24, rounded caps and joins, drawn in `currentColor`: **home** (2px stroke), **play** and **pause** (filled). They live inline in `components/Playing.tsx` and in the Icons asset group here. Don't add icons to Teo's screens; a new control is a new decision, not a new glyph. The app icon is warm headphones and a crescent moon on night blue (`scripts/make-icons.mjs`).

## Voice

- **To Teo:** almost nothing. "Bonjour Teo". An error is one short line in French ("Pas de connexion. On réessaie…"), never a code or a demand.
- **To parents:** plain English, sentence case, short. Say what will happen ("Pauses at the end of the episode"), not how it works. Durations as "1 h 38 min", times as "7:42 am", in the phone's local time.
- **Never:** exclamation marks, praise ("Great job!"), urgency, emoji.

## Components

| Component | Where | Status |
| --- | --- | --- |
| CoverArt | everywhere | in code (`Cover.tsx`) |
| ProgressBar | home cards, playing, autostart | in code (`.bar`) |
| ContinueCard | home, top | in code as `.home-item` |
| NewPickCard | home, middle | in code (`.home-item.is-new` in `Home.tsx`) |
| SurpriseCard | home, bottom | in code (`Surprise.tsx`) |
| HoldToOpen | home greeting | in code (`Home.tsx`) |
| HomeButton, PlayPauseButton | playing | in code (`Playing.tsx`) |
| LoadingAndError | playing | in code |
| HomeScreen, PlayingScreen | screen layouts | in code |
| SessionHistory | setup, top | in code (`.history` in `Setup.tsx`) |
| ShowSwitch | setup library | in code (`.show-toggle` in `Setup.tsx`) |
| Toggle, SettingsRow | setup | in code |

## Accessibility

- Text meets 4.5:1 in both themes (`ink` 15:1 night / 13.9:1 paper; `ink-muted` 7.9:1 / 6.0:1).
- Focus ring: 3px `accent`, 4px offset, on every button (parents with a keyboard, Switch Control).
- Every kid control has an `aria-label` ("Play Bestioles", "Back to the pictures", "Surprise").
- Fixed in PR #1: `control-off` on paper is now #8c877b (3.6:1 on the white card, was 1.7:1), and fallback cover titles on tints 1 and 5 use `on-accent` (white was 1.8:1 and 3.0:1).

## Mapping to the code

`app/globals.css` uses these token names one to one (PR #1). The old names mapped like this: `--night` → `surface`, `--night-2` → `surface-raised`, `--cream` → `ink`, `--muted` → `ink-muted`, `--dim` → `ink-dim`, `--paper` and `--ink` → the paper theme's `surface` and `ink`, `--ink-2` → paper `ink-muted`, `--orange` → `accent-strong`, `--green` → `positive`. Spacing drift rounded off in the same PR: home card gap 26px → `space-7` (28px), library gap 10px → `space-3` (12px). Class names in `components/bundle.css` match the app's, so styles can be lifted across.

## Not synced

- Built from `app/globals.css`, `components/*.tsx` and `scripts/make-icons.mjs` at main@7fb3b40, plus the sessions spec (Continue, New pick, Surprise me, session history) and the approved screen mockup.
- Previews are hand-written static HTML and CSS, not the React components: the app's components are wired to its player state and weren't bundled. Their class names match the app.
- New tokens not in the code yet: `gift-paper`, `gift-ribbon`, `gift-dot`, `on-accent`, `scrim`, `control-off` (night), and the `size`, `duration` and `easing` families. The Surprise card's look and timings are a proposal to review.
- No font files: Nunito is served by Google Fonts through `next/font`.
