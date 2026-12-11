# CoverArt

The square picture that stands for a show; it is how Teo recognises everything in the app.

- **Big** (home, playing): `radius-lg`, `shadow-cover`, width up to `cover-home-max` / `cover-playing-max`. **Small** (setup): `radius-md`, `shadow-cover-small`.
- Normally the show's own artwork, no words on top. If the image fails, the cover fills with one of `cover-tint-1`…`cover-tint-8`, picked from the show id so a show keeps its colour, and shows the title in `cover-title`. Light tints (1, 5) take `on-accent` text; the rest white.
- The language badge (`FR` `EN` `ES`) sits top right on `scrim` in the `badge` style. It is the only text Teo needs to read, and it tells parents the mix at a glance.
- The consumer supplies: the image URL, the show title, the language, and the tint index.
- Code: `components/Cover.tsx`. Its fallback text is always white today; switch to `on-accent` on tints 1 and 5 (1.8:1 and 3.0:1 in white).
