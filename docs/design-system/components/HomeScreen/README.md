# HomeScreen

Three cards and a greeting, nothing else. Continue on top, New pick under it, Surprise me at the bottom.

- `surface` night background, `space-6` side padding, cards `space-7` apart (`space-5` on small phones), all centred.
- Covers shrink so the three cards always fit without scrolling: width = min(78vw, `cover-home-max`, (100dvh − greeting − Surprise − gaps) ÷ 2).
- The cards change only when a new session starts (30 minutes after audio last played). Within a session, home looks identical every time Teo comes back.
