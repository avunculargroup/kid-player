# ContinueCard

The first card on home: the show that was playing when the last session ended, with its progress bar. Tap resumes from the saved spot.

- A big Cover plus a ProgressBar, `space-3` apart, the whole card one button (`aria-label` "Play <show>").
- Press: scale 0.97 over `dur-press-card`. Nothing else moves.
- Always the top card, so the habit is "top picture = carry on".
- On the very first launch there is nothing to continue: the slot becomes a second NewPickCard in another language.
- The consumer supplies: the show (cover, title, language) and the percent through the current episode.
- Code today: `.home-item` in `components/Home.tsx` (both slots use it).
