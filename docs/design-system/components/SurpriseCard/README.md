# SurpriseCard

A wrapped present under the two covers: Teo's one game of chance per session. Tap it, it unwraps to show a cover, then the story starts on its own.

**Look.** Full cover width, `surprise-height` tall (112px), `radius-lg`, `shadow-cover`. Wrapping paper in `gift-paper` with soft `gift-dot` polka dots, a `gift-ribbon` cross through the middle, and a bow on the crossing (centred, so the card crops evenly at any width). No words, no question mark, no cover art. The shape alone has to say "present", and the low, wide format says "not a third show".

**Unwrap** (`dur-unwrap`, 1.5 s, all `ease-gentle` unless noted):

| time | what moves |
| --- | --- |
| 0 to 300ms | a small wiggle, ±1.5° (anticipation) |
| 300 to 800ms | ribbons slide off; the bow pops up and away (`ease-pop`, the app's only overshoot) |
| 800 to 1500ms | the paper parts left and right and fades; the cover settles from 1.06 to 1 |

Then the card shows the cover face up with a small bow in its corner, and an accent bar under it fills over `dur-autostart` (3 s) before playback starts. Tapping during those 3 seconds starts it straight away. There is no reroll.

**Revealed state.** The surprise is fixed for the session, so coming back home shows it already unwrapped, with the bow tag, and a tap plays it like any card.

**Calm rules.** One wiggle, never an idle animation or a shimmer to attract taps. No sound effect. With `prefers-reduced-motion`, the present simply crossfades to the cover in 300ms.

The consumer supplies: the surprise show and whether it has been revealed this session. `aria-label` "Surprise", then "Play <show>" once revealed. New component, not in the code yet (spec: Home screen).
