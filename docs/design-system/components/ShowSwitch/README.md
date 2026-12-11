# ShowSwitch

A library tile that is also an on/off switch for "can appear on Teo's home screen". It replaces the two-slot picker.

- Small Cover, a dot (`positive` on, `control-off` off), the name in `tile-label`, and the word On or Off. Off dims the cover to 35% greyscale and strikes the name, so state never relies on colour alone.
- Grid of 4, `space-3` gaps, grouped by language under a `group-title`.
- Whole tile is the tap target, `aria-pressed` carries the state.
