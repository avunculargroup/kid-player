# PlayingScreen

Home button, the cover, titles, a progress bar that can't be touched, and one big play/pause. That is the whole screen.

- Order top to bottom: HomeButton, cover (`cover-playing-max`, tap = play/pause, 60% when paused), `episode-title` + `show-title`, thick ProgressBar with `time`, PlayPauseButton pinned to the bottom.
- When an episode ends the next starts by itself, then a related show. The screen just swaps the picture and titles; no "up next" card, no countdown.
