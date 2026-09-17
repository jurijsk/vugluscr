## TODO ✅ ⬜

⬜ make it work with infinite scroll e.g. twitter — the rail reads
`scrollHeight` on layout, so a list that grows as you reach the bottom keeps
rescaling the thumb under the pointer

Mid-drag is already handled — a drag captures its geometry once and pins the
thumb to the pointer — so what is left is growth *outside* a drag, plus the
thumb's height still rescaling during one and the captured gain going stale if
the list grows a lot mid-drag.

⬜ publish to a registry — the name `vugluscr` is unclaimed on npm; until then
consumers install from the repo or a local path

⬜ horizontal markers / a horizontal rail — `Scrollable` already carries the
horizontal axis, but nothing renders it

⬜ genuinely fine positioning needs a fixed step, not a proportional one

One track pixel is the floor for anything proportional, and on a long document
one track pixel is still ~950–1400 document px. So the nudge above makes small
*track* movements reachable but not small *document* ones — the rail cannot
deliver line-level positioning at that ratio, and today the wheel and the
keyboard are what covers it. If fine positioning is a goal in its own right, the
increment wants to be a fixed document amount (an arrow-button step) rather than
a share of the track.
