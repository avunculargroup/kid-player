# ProgressBar

A thin accent line that says "you've been here", never a control.

- Track `track`, fill `accent`, `radius-pill`. Home cards use `bar` (8px); playing uses `bar-thick` (10px) with `time` labels under it.
- Not draggable, no thumb, no scrubbing. Teo can't lose his place by brushing it.
- Width eases with `dur-progress` `ease-linear`, so it creeps rather than jumps.
- The same bar, filling over `dur-autostart`, is the countdown after a Surprise reveal.
