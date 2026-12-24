# Drawing style and the join to Exo

**Grammar.** Pencil = expected here today. Ink + colour = photographed within 25 mi (40 km), past 3 weeks. Nothing else means anything, so nothing else gets a legend.

**Kit** (`insects.js`): `Pen` draws wash first, then line (ink vs pencil; `nib` = weight), then hairs. `drawInsect(sp, ink)` returns `{body, wing}` canvases: head up, body axis on x = 0, units where the fly's wing reach is about 1. `species.js` holds one short recipe per species. `sheet.html` shows all (add `?pencil`, `?from=72`).
Colours: paper #fbf6ea, ink #29262c, soft ink #5b565c, night #28304f. Type: Instrument Serif only, at 28, 21, 19 and 16 px. Pencil lines are hatched on one diagonal and slightly doubled; ink lines are heavier at the leading edge of a wing.

**Layout.** A plate and its caption: the drawing fills the screen, all text and buttons are on the paper under it. Over the drawing only names and three icons.

**Words.** Plain facts, short, no similes. If the drawing says it, don't write it.

**One hand.** Everything that lives or grows is drawn the same way: a few flat washes, hatching that follows the form, a bold ink outline. No photo textures, soft shadows or blurred edges.

**The join.** `closeR()` in `app.js` sets how near the camera goes to one insect (tap, or pinch past the meadow). Flat art holds up at that size; closer than that is Exo's. Proposal:
1. Exo takes over on a further pinch (or a tap on the close-up), from the same pose: seen from above, head up, same screen size, same day, place and light.
2. The first Exo frame matches the flat drawing's outline and colours, then gains depth as it turns.
3. In pencil or ink exactly as the meadow had it, so an unseen species can be explored as a pencil creature.
4. Pinch out returns to the meadow.
It needs only: species row, ink yes/no, lat/lng, day, night yes/no, on-screen centre and length in px. No separate loading screen or page.
Scene here is three.js r128, `FOV` = 50 in `app.js`; load Exo's code when the meadow opens.

**The hook, built.** Tap the insect in its close-up, or pinch past it, and `app.js` fires a `hatch:creature` event on `window` with
`{atlas, name, latin, lat, lng, place, day, night, ink, screen: {x, y, length}}`. Call `preventDefault()` to take over; call `journal.unlook()` to return to the meadow.
