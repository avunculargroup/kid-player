# LoadingAndError

What fills the cover slot while a feed loads, and how a failure is said.

- Loading: a `surface-raised` square at cover size with a 48px spinner (`track` ring, `accent` head, `dur-spin` per turn).
- Error: one short line in `accent`, centred under the cover. In French, because it's for Teo first; no codes, no red, no alert sound.
- During autoplay a broken episode waits 10 s then moves on; the screen never asks Teo to do anything about it.
