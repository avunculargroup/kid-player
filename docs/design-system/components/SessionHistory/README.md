# SessionHistory

The first thing in parent setup: one totals line, then one row per session, newest first.

- Totals in the `total` style: "This week: 6 h 12 min", with "over 5 sessions" under it.
- Each row: day and start–end times (`row-label` + `row-hint`), listened time right-aligned in tabular numerals, the shows played in `ink-muted` on one line, and a thin meter showing the session against 2 hours (the patch target) in `accent-strong`.
- A session still open says **Now** in `positive` with a dot instead of an end time.
- Listened time counts only seconds of audio actually playing. Times in the phone's local time. 90 days kept.
- Card: `surface-raised`, `radius-md`, rows split by `track` hairlines. New component (spec: Parent setup).
