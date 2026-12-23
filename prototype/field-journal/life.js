// One insect's year. LIFE says what stage each of sixteen species is in on every day from 1 March (60) to the end of
// February (424; above 365 is next year), following one line of descent in northern Illinois and southern Wisconsin.
// drawStage draws the stages that the wings (insects.js) and the winter beds (winter.js) do not already show.
//   stage: 'adult', 'winter' (show drawHide), 'away' (out of the region), or a drawing in STAGES for that species.
//   say:   one plain sentence, 90 characters at most, true for that stage at that date.
// Dates are middle-of-the-road ones from regional sources; a warm or cold spring moves the early ones by two weeks.
// Where a species has several broods, the last one shown is always the one that meets the winter.
const LIFE = {
  // Two rounds are drawn out of three or so: the first egg of the year, and the round that will fly to Mexico.
  'Monarch': [
    { from: 60, stage: 'away', say: 'Still in the mountains of Mexico, about to start north.' },
    { from: 84, stage: 'away', say: 'The next generation grows up in Texas and the South, then flies on to us.' },
    { from: 132, stage: 'adult', say: 'Back in May: a child or grandchild of the ones that wintered in Mexico.' },
    { from: 142, stage: 'egg', say: 'One egg, no bigger than a pinhead, under a young milkweed leaf.' },
    { from: 146, stage: 'young1', say: 'Just hatched. It nibbles a small arc where the sticky sap runs less.' },
    { from: 152, stage: 'young2', say: 'Two weeks of eating milkweed, and it is two thousand times heavier.' },
    { from: 158, stage: 'hang', say: 'Done eating. It hangs in a J for most of a day before its last molt.' },
    { from: 160, stage: 'pupa', say: 'A jade case with gold dots. Inside, everything is being rebuilt.' },
    { from: 171, stage: 'emerging', say: 'Out at last, pumping up soft wings beside the clear, empty case.' },
    { from: 173, stage: 'adult', say: 'A June adult lives only a few weeks, and spends them on milkweed.' },
    { from: 194, stage: 'adult', say: 'By July this is its child, already laying eggs of its own.' },
    { from: 219, stage: 'egg', say: 'An August egg. This one is different: it will grow up to fly to Mexico.' },
    { from: 223, stage: 'young1', say: 'A day old and hungry. Its first meal was its own eggshell.' },
    { from: 229, stage: 'young2', say: 'Fat on late-summer milkweed. The bright stripes tell birds it tastes bad.' },
    { from: 235, stage: 'hang', say: 'Hanging in a J from a pad of its own silk.' },
    { from: 237, stage: 'pupa', say: 'The last chrysalis of the line. On its final day the wings show through.' },
    { from: 249, stage: 'emerging', say: 'The traveler is out. This one can live eight months, not four weeks.' },
    { from: 251, stage: 'adult', say: 'It drinks nectar and drifts south. It will not lay eggs until spring.' },
    { from: 280, stage: 'away', say: 'On its way to Mexico, a place it has never seen.' },
    { from: 320, stage: 'away', say: 'In Mexico, clustered on fir trees with millions of others.' },
  ],
  'Black Swallowtail': [
    { from: 60, stage: 'winter', say: 'A brown chrysalis on a dry stem, still as a twig.' },
    { from: 134, stage: 'emerging', say: 'Eight months in there, and it is out in a few minutes.' },
    { from: 137, stage: 'adult', say: 'The first brood, looking for dill, parsley and wild carrot.' },
    { from: 151, stage: 'egg', say: 'One pale yellow egg on the tip of a dill leaf.' },
    { from: 157, stage: 'young1', say: 'Black with a white saddle, it passes for a bird dropping.' },
    { from: 168, stage: 'young2', say: 'Now green with black bands. Bother it and two orange horns pop out.' },
    { from: 180, stage: 'pupa', say: 'A summer chrysalis, often green, slung from a stem by a silk thread.' },
    { from: 195, stage: 'emerging', say: 'The second brood opens in July.' },
    { from: 198, stage: 'adult', say: 'The summer brood, when you see the most of them in the garden.' },
    { from: 214, stage: 'egg', say: 'This egg’s chrysalis will be the one that waits out the winter.' },
    { from: 219, stage: 'young1', say: 'A small spiny dropping of a caterpillar, out in plain sight.' },
    { from: 229, stage: 'young2', say: 'It can strip a parsley plant, then walk off to find a stem.' },
    { from: 243, stage: 'pupabrown', say: 'Brown this time, to match the stems of fall. It will not open until May.' },
    { from: 335, stage: 'winter', say: 'The same chrysalis, now with snow on it.' },
  ],
  'Tiger Swallowtail': [
    { from: 60, stage: 'winter', say: 'A chrysalis like a stub of broken twig, held by one loop of silk.' },
    { from: 137, stage: 'emerging', say: 'Mid-May. The broken twig splits, and a tiger climbs out.' },
    { from: 140, stage: 'adult', say: 'The spring brood, sailing high around the treetops.' },
    { from: 158, stage: 'egg', say: 'One round green egg on a wild cherry leaf.' },
    { from: 167, stage: 'young1', say: 'Small, brown and white: a very good bird dropping.' },
    { from: 183, stage: 'young2', say: 'Big and green, with two false eyes. The real head is tucked below.' },
    { from: 200, stage: 'pupa', say: 'It turned brown, walked down, and became a piece of bark.' },
    { from: 217, stage: 'emerging', say: 'The August brood comes out, just in time for the tall summer flowers.' },
    { from: 220, stage: 'adult', say: 'The summer brood, often on joe-pye weed and thistles.' },
    { from: 232, stage: 'egg', say: 'The last egg of the year’s line, laid high in a cherry or ash.' },
    { from: 240, stage: 'young1', say: 'A young one, on a leaf where birds are looking for food.' },
    { from: 256, stage: 'young2', say: 'It rests on a leaf it has curled a little with silk, eyes to the front.' },
    { from: 276, stage: 'pupa', say: 'A chrysalis low on a trunk or in the leaves. It will wait until May.' },
    { from: 335, stage: 'winter', say: 'The same chrysalis, under snow or just above it.' },
  ],
  // One brood a year here. It lives almost a full year as an adult, so most of this list is one animal.
  'Mourning Cloak': [
    { from: 60, stage: 'winter', say: 'Asleep behind loose bark, until the first sunny day above 50 or so.' },
    { from: 77, stage: 'adult', say: 'Out before the flowers. It lives on tree sap.' },
    { from: 114, stage: 'egg', say: 'Its eggs, set in a neat ring around a willow twig.' },
    { from: 128, stage: 'young1', say: 'The whole family hatches together and eats side by side.' },
    { from: 144, stage: 'young2', say: 'Black spines, red spots, and still in company.' },
    { from: 159, stage: 'pupa', say: 'They wander off to hang alone. If touched, the chrysalis twitches.' },
    { from: 171, stage: 'emerging', say: 'Around the longest day of the year, the new one comes out.' },
    { from: 174, stage: 'adult', say: 'It feeds for a while, then hides and rests through the summer heat.' },
    { from: 255, stage: 'adult', say: 'Awake again, eating sap and fallen fruit to fatten up for winter.' },
    { from: 305, stage: 'winter', say: 'Behind the bark again. It came out in June and can live until next May.' },
  ],
  'Viceroy': [
    { from: 60, stage: 'winter', say: 'A tiny caterpillar, asleep in a leaf it rolled last fall.' },
    { from: 121, stage: 'young1', say: 'Awake again. It eats the willow’s catkins and first small leaves.' },
    { from: 136, stage: 'young2', say: 'Lumpy, blotched and horned: a bird dropping that eats willow.' },
    { from: 151, stage: 'pupa', say: 'The disguise goes on. The chrysalis looks like a dropping too.' },
    { from: 161, stage: 'emerging', say: 'Out comes an orange butterfly that birds take for a monarch.' },
    { from: 164, stage: 'adult', say: 'The first brood of adults, seldom far from willows.' },
    { from: 178, stage: 'egg', say: 'One egg at the very tip of a willow leaf, round and pitted.' },
    { from: 184, stage: 'young1', say: 'It eats from the tip and rests out on the bare rib of the leaf.' },
    { from: 195, stage: 'young2', say: 'Nearly grown in three weeks, now that it is warm.' },
    { from: 206, stage: 'pupa', say: 'Ten days or so in the chrysalis at this time of year.' },
    { from: 216, stage: 'emerging', say: 'The late-summer brood opens.' },
    { from: 219, stage: 'adult', say: 'These lay the eggs whose caterpillars will have to face the winter.' },
    { from: 232, stage: 'egg', say: 'A late egg, green and pitted like a tiny golf ball.' },
    { from: 238, stage: 'young1', say: 'This one stops growing while it is still tiny.' },
    { from: 255, stage: 'bed', say: 'It rolls a leaf stub into a sleeping bag and ties the stem to the twig.' },
    { from: 325, stage: 'winter', say: 'The other leaves have blown away. This one is tied on, with it inside.' },
  ],
  'Cabbage White': [
    { from: 60, stage: 'winter', say: 'A chrysalis with one thread around its waist, near last year’s cabbages.' },
    { from: 112, stage: 'emerging', say: 'A mild week in late April is enough to open it.' },
    { from: 115, stage: 'adult', say: 'One of the first fresh butterflies of spring.' },
    { from: 129, stage: 'egg', say: 'One yellow egg, ribbed and standing on end, on a cabbage leaf.' },
    { from: 135, stage: 'young1', say: 'It chews small holes, and its color is already the leaf’s.' },
    { from: 145, stage: 'young2', say: 'Velvet green with a thin yellow line, stretched along a leaf rib.' },
    { from: 156, stage: 'pupa', say: 'A small chrysalis with a few points, close to where it fed.' },
    { from: 166, stage: 'emerging', say: 'A summer chrysalis takes only a week or two.' },
    { from: 168, stage: 'adult', say: 'The next brood, already out over the garden in June.' },
    { from: 200, stage: 'adult', say: 'By now it is that one’s children. Several broods fit in one summer.' },
    { from: 246, stage: 'egg', say: 'A September egg. Its chrysalis will be the one that waits for spring.' },
    { from: 252, stage: 'young1', say: 'Small, green, and in no hurry as the nights cool.' },
    { from: 266, stage: 'young2', say: 'Cabbage and kale stand well into fall, and so does it.' },
    { from: 283, stage: 'pupa', say: 'It has left the cabbages to find a stem, a fence or a wall.' },
    { from: 335, stage: 'winter', say: 'The same chrysalis, waiting for April.' },
  ],
  'Cecropia Moth': [
    { from: 60, stage: 'winter', say: 'A brown silk cocoon with a second one inside, bound along the twig.' },
    { from: 147, stage: 'emerging', say: 'It pushes out of the loose end of the silk in the morning and hangs to dry.' },
    { from: 150, stage: 'adult', say: 'Our largest moth. It has no working mouth and about two weeks to live.' },
    { from: 161, stage: 'egg', say: 'A short row of speckled eggs on a cherry leaf.' },
    { from: 173, stage: 'young1', say: 'They hatch black and bristly, and stay close together at first.' },
    { from: 186, stage: 'young2', say: 'Now yellow, and the knobs along its back begin to color.' },
    { from: 205, stage: 'young3', say: 'As long as your finger, with red, yellow and blue knobs.' },
    { from: 236, stage: 'cocoon', say: 'It ties leaves around itself with silk, then spins one case inside another.' },
    { from: 310, stage: 'winter', say: 'The leaves are gone, and the cocoon is plain to see on the bare twig.' },
  ],
  // One brood is the rule in Wisconsin; Chicago's latitude sometimes gets a small second one.
  'Luna Moth': [
    { from: 60, stage: 'winter', say: 'A papery cocoon in a fallen leaf, somewhere on the floor of the woods.' },
    { from: 150, stage: 'emerging', say: 'It cuts its way out with two small hooks and climbs up to unfold.' },
    { from: 153, stage: 'adult', say: 'A week of life, all of it after dark. It never eats.' },
    { from: 163, stage: 'egg', say: 'Small brown-speckled eggs on a birch leaf.' },
    { from: 174, stage: 'young1', say: 'Bright green from the start, with fine hairs.' },
    { from: 192, stage: 'young2', say: 'Plump and lime green, with a yellow line and small red dots.' },
    { from: 219, stage: 'cocoon', say: 'It goes red-brown, then spins a thin cocoon with a leaf around it.' },
    { from: 325, stage: 'winter', say: 'The leaf is one of thousands now. The pupa inside is alive.' },
  ],
  'Isabella Tiger Moth': [
    { from: 60, stage: 'winter', say: 'The woolly bear, curled under a log. It can freeze and thaw out alive.' },
    { from: 85, stage: 'young2', say: 'Thawed, hungry, and eating the first green leaves.' },
    { from: 125, stage: 'cocoon', say: 'It weaves its own hairs into a cocoon.' },
    { from: 150, stage: 'adult', say: 'The moth hardly anyone knows, though everyone knows the caterpillar.' },
    { from: 163, stage: 'egg', say: 'A patch of small pale eggs, laid close together.' },
    { from: 173, stage: 'young1', say: 'Tiny and bristly, not yet black and rust.' },
    { from: 192, stage: 'young2', say: 'The summer woolly bear, eating dandelion and plantain.' },
    { from: 209, stage: 'cocoon', say: 'The summer cocoon takes only a few weeks.' },
    { from: 226, stage: 'adult', say: 'The second brood of moths. Look for them around porch lights.' },
    { from: 238, stage: 'egg', say: 'The eggs of this fall’s woolly bears.' },
    { from: 247, stage: 'young1', say: 'Small, bristly, and growing fast while it is warm.' },
    { from: 267, stage: 'young2', say: 'Crossing the road, looking for a place to sleep.' },
    { from: 320, stage: 'winter', say: 'Curled up under the leaves. Its stripe cannot tell you how cold it will be.' },
  ],
  // The line here runs from a queen to her daughter: she founds, the daughter carries on.
  'Common Eastern Bumble Bee': [
    { from: 60, stage: 'winter', say: 'A young queen, alone underground.' },
    { from: 114, stage: 'adult', say: 'The queen flies low over the grass, looking for an old mouse hole.' },
    { from: 129, stage: 'egg', say: 'She sits on her first eggs to warm them, a pot of nectar in reach.' },
    { from: 135, stage: 'young1', say: 'White grubs in a wax cradle. She does all the shopping herself.' },
    { from: 144, stage: 'pupa', say: 'The grubs have spun silk cocoons. The queen lies on top like a hen.' },
    { from: 152, stage: 'nest', say: 'The first workers are out. From now on the queen stays home.' },
    { from: 176, stage: 'adult', say: 'The bees you see now are workers, all of them her daughters.' },
    { from: 206, stage: 'colony', say: 'Midsummer: hundreds of bees, and empty cocoons used as honey pots.' },
    { from: 238, stage: 'adult', say: 'New queens and males leave the nest to find mates.' },
    { from: 292, stage: 'winter', say: 'The new queen has dug in. Her mother and all the workers die with the frosts.' },
  ],
  'Common Whitetail': [
    { from: 60, stage: 'winter', say: 'A stout nymph, half buried in the mud under the ice.' },
    { from: 88, stage: 'young2', say: 'The ice is off. It lies in the mud and grabs what swims past.' },
    { from: 143, stage: 'emerging', say: 'It climbs a reed, splits its skin, and is a dragonfly by breakfast.' },
    { from: 148, stage: 'adult', say: 'Only an old male has the chalk-white body. Young ones start out brown.' },
    { from: 182, stage: 'egg', say: 'She taps the water with her tail and leaves a few dozen eggs each time.' },
    { from: 192, stage: 'young1', say: 'A hatchling the size of a comma, already hunting.' },
    { from: 222, stage: 'young2', say: 'Growing up in the mud while the last adults fly overhead.' },
    { from: 345, stage: 'winter', say: 'Ice above, mud below. It hardly moves, and waits.' },
  ],
  'Asian Lady Beetle': [
    { from: 60, stage: 'winter', say: 'Packed in a wall or window frame with dozens more.' },
    { from: 92, stage: 'adult', say: 'Leaving the house, to look for aphids.' },
    { from: 129, stage: 'egg', say: 'About twenty yellow eggs, stood on end near a crowd of aphids.' },
    { from: 133, stage: 'young1', say: 'A tiny black thing with six legs. It eats aphids from day one.' },
    { from: 139, stage: 'young2', say: 'Like a small alligator, black and orange, eating aphids all day.' },
    { from: 148, stage: 'pupa', say: 'Glued to a leaf by its tail for five or six days.' },
    { from: 154, stage: 'emerging', say: 'It comes out plain and pale. The spots show up within hours.' },
    { from: 156, stage: 'adult', say: 'A month from egg to adult, so a summer holds several broods.' },
    { from: 215, stage: 'egg', say: 'Later in the line now: the eggs of the ones that will winter indoors.' },
    { from: 219, stage: 'young1', say: 'Hatched, and off to find its first aphid.' },
    { from: 225, stage: 'young2', say: 'It may eat hundreds of aphids, and other lady beetles too.' },
    { from: 235, stage: 'pupa', say: 'Still, but not helpless: it jerks upright if an ant comes near.' },
    { from: 241, stage: 'emerging', say: 'New and soft, waiting for its color.' },
    { from: 243, stage: 'adult', say: 'It fattens on aphids, and on ripe grapes and apples.' },
    { from: 278, stage: 'adult', say: 'On warm October afternoons they gather on sunny walls.' },
    { from: 306, stage: 'winter', say: 'Inside for the winter, in a heap.' },
  ],
  // Its first year or two are spent underground; this is the line from one summer's egg to the next.
  'Big Dipper Firefly': [
    { from: 60, stage: 'winter', say: 'A larva down in the soil, waiting for it to warm.' },
    { from: 98, stage: 'young2', say: 'Hunting worms and snails in the damp soil. It glows, too.' },
    { from: 144, stage: 'pupa', say: 'In a small room of earth it turns into a beetle, still faintly glowing.' },
    { from: 158, stage: 'adult', say: 'Each male swoops up as he flashes, drawing a J in the dusk.' },
    { from: 190, stage: 'egg', say: 'Round eggs in the damp soil. They hatch in about three weeks.' },
    { from: 212, stage: 'young1', say: 'A new larva, a few millimeters long, with a light at its tail.' },
    { from: 252, stage: 'young2', say: 'Growing. It may take two years to become a firefly.' },
    { from: 325, stage: 'winter', say: 'Deeper in the soil now, below the worst of the cold.' },
  ],
  'Chinese Mantis': [
    { from: 60, stage: 'winter', say: 'A hundred or more eggs in a round case of dried foam.' },
    { from: 92, stage: 'egg', say: 'Still in the case. It takes weeks of real warmth to wake them.' },
    { from: 141, stage: 'emerging', say: 'They pour out together, dangling on fine threads until they can walk.' },
    { from: 145, stage: 'young1', say: 'An ant-sized hunter. Most will not live out the month.' },
    { from: 183, stage: 'young2', say: 'Half grown. The wings are still only pads on its back.' },
    { from: 224, stage: 'adult', say: 'Full grown, with wings, and able to catch a bee or a butterfly.' },
    { from: 270, stage: 'laying', say: 'She whips up foam on a stem and lays her eggs in it as it sets.' },
    { from: 292, stage: 'egg', say: 'The case has hardened. The adults die in the first hard frosts.' },
    { from: 335, stage: 'winter', say: 'Snow on the case, a hundred or more eggs inside.' },
  ],
  'Common True Katydid': [
    { from: 60, stage: 'winter', say: 'Flat gray eggs, tucked in the bark of a tree.' },
    { from: 92, stage: 'egg', say: 'Still eggs. They wait until the tree has leaves to eat.' },
    { from: 142, stage: 'young1', say: 'Hatched, wingless, with feelers much longer than itself.' },
    { from: 174, stage: 'young2', say: 'Leaf green and nearly grown, up in the crown of an oak.' },
    { from: 203, stage: 'adult', say: 'From late July the treetops argue all night: katy-did, katy-didn’t.' },
    { from: 250, stage: 'adult', say: 'She pushes her eggs into the bark. The calls slow as nights cool.' },
    { from: 288, stage: 'egg', say: 'Frost has silenced the adults. Only the eggs are left.' },
    { from: 335, stage: 'winter', say: 'Flat gray eggs, tucked in the bark. No one is left to call.' },
  ],
  // We join it for its last spring below ground.
  'Scissor Grinder Cicada': [
    { from: 60, stage: 'winter', say: 'A nymph on a tree root, near the end of its years below ground.' },
    { from: 95, stage: 'young2', say: 'Its last spring down here. It has been sipping roots for years.' },
    { from: 190, stage: 'emerging', say: 'Up a trunk after dark. The skin splits and a pale cicada leans out.' },
    { from: 196, stage: 'adult', say: 'He sounds like a knife on a grindstone, mostly toward evening.' },
    { from: 232, stage: 'egg', say: 'She has cut slits in a twig and set her eggs inside.' },
    { from: 276, stage: 'young1', say: 'Each hatchling, small as an ant, drops from the twig and digs.' },
    { from: 325, stage: 'winter', say: 'On its first root. It will be years before anyone hears it.' },
  ],
};

/** The entry for a species on a day (60 to 424; an earlier day counts as next year), with its place in the list. */
function lifeAt(name, day) {
  const l = LIFE[name]; if (!l) return null; if (day < 60) day += 365;
  let k = l.length - 1; while (k > 0 && l[k].from > day) k--;
  return { ...l[k], index: k };
}

// ---- the drawings ----
// Closed in a function: helpers such as leaf, twig and soil must not take names the page or winter.js may want.
const { STAGES, drawStage } = (() => {
const { PI, sin, cos, min, max, hypot, atan2, abs } = Math, BOX = { x: -.55, y: -.55, w: 1.1, h: 1.1 }, INK = '#1d1a1e';
const bounds = (pts) => { let a = 9, b = 9, c = -9, d = -9; for (const [x, y] of pts) { a = min(a, x); b = min(b, y); c = max(c, x); d = max(d, y); } return [a, b, c, d]; };
/** Paths that know their own bounds, so that hatching and gradients need not cover the whole page. */
const area = (pts) => { const p = smooth(pts); p.bb = bounds(pts); return p; };
const poly = (pts) => { const p = new Path2D(); pts.forEach((q, k) => (k ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); p.bb = bounds(pts); return p; };
const oval = (x, y, rx, ry = rx, rot = 0) => { const p = ell(x, y, rx, ry, rot), r = max(rx, ry); p.bb = [x - r, y - r, x + r, y + r]; return p; };
/** Points along a smooth line, evenly dense: what both pen strokes and bodies are built from. */
function trace(pts, per = 7, closed = false) {
  const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[max(0, min(n - 1, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let s = 0; s < per; s++) { const u = s / per, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((m) => .5 * (2 * b[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u * u + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * u ** 3))); }
  out.push(closed ? pts[0] : pts[n - 1]); return out;
}

/** A Pen with a wrist: lines swell and taper, washes are lit from the upper left whichever way a shape is turned. */
class Hand extends Pen {
  constructor(ink, seed) { super(BOX, 640, ink, seed, .8); this.k = 1; this.home = this.g.getTransform(); this.back = this.home.inverse(); }
  u(a, b) { return a + this.r() * (b - a); }
  // What insects.js draws with (KIT) comes through here: `rub` first clears its outline, and pencil keeps its own width.
  wash(path, c, a = 1) { if (this.rub) return this.clear(path); return this.ink ? super.wash(path, c, a) : this.hatch(path, c, min(1, a)); }
  line(path, w = 1, c, a = 1) { if (this.rub) return; if (this.ink) return super.line(path, w, c, a); const g = this.g; for (let n = 0; n < 2; n++) { g.save(); g.translate(this.j(.004 / this.k), this.j(.004 / this.k)); g.strokeStyle = `rgba(62,58,64,${(.72 - .3 * n) * a})`; g.lineWidth = .0058 * min(2.4, w) ** .8 / this.k; g.stroke(path); g.restore(); } }
  hairs(...a) { if (!this.rub) super.hairs(...a); }
  /** Draw inside a moved, turned and scaled frame. Lines keep their real width. `flip` mirrors left to right. */
  at(x, y, s, rot, fn, flip = false) {
    const { g, box: b, nib: n, k } = this; g.save(); g.translate(x, y); g.rotate(rot); g.scale(flip ? -s : s, s);
    this.box = { x: -1.2, y: -1.2, w: 2.4, h: 2.4 }; this.nib = n / s * .8; this.k = k * s; fn(this); this.box = b; this.nib = n; this.k = k; g.restore();
  }
  /** Where a path's bounds fall on the page; then work in page space, so light and hatching keep one direction. */
  page(path) {
    const m = this.back.multiply(this.g.getTransform()), [a, b, c, d] = path.bb || [-1, -1, 1, 1];
    const r = bounds([[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f])); this.g.setTransform(this.home); const q = .02 + .1 * max(r[2] - r[0], r[3] - r[1]); return [r[0] - q, r[1] - q, r[2] + q, r[3] + q];
  }
  hatch(path, c, a = 1) {
    const g = this.g, d = min(1, dark(c) * a); if (d < .1) return; g.save(); g.clip(path); const [x0, y0, x1, y1] = this.page(path), h = y1 - y0 + .02, gap = .027 - .016 * d;
    g.strokeStyle = `rgba(74,70,74,${.17 + .43 * d})`; g.lineWidth = .0046; g.beginPath();
    for (let o = Math.floor((x0 - h * .75) / gap) * gap; o < x1; o += gap) { g.moveTo(o + this.j(.003), y0 - .01); g.lineTo(o + h * .75 + this.j(.005), y1 + .01); }
    g.stroke(); g.restore();
  }
  tint(path, c, a = .88) {
    const g = this.g; if (!this.ink) return this.hatch(path, c, min(1, a * 1.1));
    const T = g.getTransform(); g.save(); g.setTransform(this.home.translate(.0022, -.0026).multiply(this.back).multiply(T)); g.clip(path);   // colour never quite meets the line
    const m = g.getTransform(), [x0, y0, x1, y1] = this.page(path), w = x1 - x0, h = y1 - y0, s = max(w, h), f = g.createLinearGradient(x0, y1, x1, y0);
    f.addColorStop(0, rgba(mix(c, '#fffaf0', .24), a)); f.addColorStop(.45, rgba(c, a)); f.addColorStop(1, rgba(mix(c, '#2a2036', .2), a)); g.fillStyle = f; g.fillRect(x0, y0, w, h);
    if (s > .09) for (let k = 0; k < (s > .34 ? 8 : 3); k++) {                 // pigment pools and thin places
      const x = this.u(x0, x1), y = this.u(y0, y1), r = s * this.u(.16, .4), l = k % 2 === 0, q = l ? mix(c, '#fffaf0', .55) : mix(c, '#1b1420', .32), b = g.createRadialGradient(x, y, 0, x, y, r);
      b.addColorStop(0, rgba(q, .4 * a)); b.addColorStop(.78, rgba(q, .17 * a)); b.addColorStop(1, rgba(q, 0)); g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.setTransform(m); g.strokeStyle = rgba(mix(c, '#1b1420', .4), .34 * a); g.lineWidth = .013 / this.k; g.stroke(path); g.restore();
  }
  /** Roundness: a shadow along the lower right edge and a little light along the upper left, m wide on the page. */
  round(path, c, m = .03, a = 1) {
    const g = this.g, T = g.getTransform(), move = (d) => this.home.translate(-d, d).multiply(this.back).multiply(T);
    if (this.ink) {
      g.save(); g.clip(path); g.lineJoin = 'round';
      for (const [d, col, al] of [[m * .38, mix(c, '#3a2430', .55), .056], [-m * .34, '#fffbee', .052]]) { g.setTransform(move(d)); g.strokeStyle = rgba(col, al * a); for (let k = 1; k <= 9; k++) { g.lineWidth = 2 * m * k / 9 / this.k; g.stroke(path); } }
      g.restore();
    } else { const q = new Path2D(); q.rect(-9, -9, 18, 18); q.addPath(path, T.inverse().multiply(move(m * .55))); g.save(); g.clip(q, 'evenodd'); this.hatch(path, '#5a5458', .85 * a); g.restore(); }
  }
  /** A pen stroke that swells and tapers. `lift`: how much thinner it ends. */
  pen(pts, w = 1, c = INK, a = .9, { lift = .5, closed = false } = {}) {
    const g = this.g, q = trace(pts, 7, closed), n = q.length - 1, f = this.u(3, 7), h = this.r() * 6;
    w *= min(1, 1.15 * this.k ** .3);                                      // small things get a finer pen
    const g0 = this.ink && n > 20 && this.r() < .4 ? this.u(.1, .8) : 2, g1 = g0 + this.u(.012, .035);       // now and then the nib skips
    for (let pass = 0; pass < (this.ink ? 1 : 2); pass++) {
      const e = this.ink ? 0 : .0042 / this.k, half = (this.ink ? .0037 * w : .0034 * min(2.4, w) ** .8) / this.k, dx = this.j(e), dy = this.j(e), L = [], R = [];
      for (let k = 0; k <= n; k++) { const t = k / n, thin = t > g0 && t < g1 ? .12 : 1, p0 = q[closed ? (k - 1 + n) % n : max(0, k - 1)], p1 = q[closed ? (k + 1) % n : min(n, k + 1)], l = hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, m = half * (closed ? 1 + .42 * sin(t * f * 2 + h) : (1.12 - lift * t) * (1 + .22 * sin(t * f + h))) * thin, x = q[k][0] + dx, y = q[k][1] + dy, nx = -(p1[1] - p0[1]) / l * m, ny = (p1[0] - p0[0]) / l * m; L.push([x + nx, y + ny]); R.push([x - nx, y - ny]); }
      g.fillStyle = this.ink ? rgba(c, a) : `rgba(62,58,64,${(.72 - .3 * pass) * a})`; g.beginPath(); L.forEach((p, k) => (k ? g.lineTo(...p) : g.moveTo(...p))); for (let k = n; k >= 0; k--) g.lineTo(...R[k]); g.closePath(); g.fill();
    }
  }
  /** A single hair or bristle. */
  hair(x, y, a, l, c = INK, w = .7, bend = 0, al = .85) { const g = this.g; g.strokeStyle = this.ink ? rgba(c, al) : `rgba(66,62,68,${.6 * al})`; g.lineWidth = .0062 * w / this.k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a) * l * .55, y + sin(a) * l * .55, x + cos(a + bend) * l, y + sin(a + bend) * l); g.stroke(); }
  clear(path) { const g = this.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(path); g.restore(); }
  /** One solid shape in front of the rest: rubbed clear, washed, rounded, outlined. `pts` are its corners. */
  form(pts, c, { w = 1, m = .02, a = .9, line = INK, la = .9, path } = {}) { const o = path || area(pts); this.clear(o); this.tint(o, c, a); if (m) this.round(o, c, m); if (w) this.pen(pts, w, line, la, { closed: true }); return o; }
  ball(x, y, rx, ry, c, o = {}) { const n = 10, r = o.rot || 0, pts = Array.from({ length: n }, (_, k) => { const t = k / n * 2 * PI, a = cos(t) * rx, b = sin(t) * ry; return [x + a * cos(r) - b * sin(r), y + a * sin(r) + b * cos(r)]; }); return this.form(pts, c, { m: min(rx, ry) * this.k * .7, ...o }); }
  /** A flat dab of colour, for spots too small for the full treatment. */
  dab(path, c, a = .95) { if (this.ink) { this.g.fillStyle = rgba(c, a); this.g.fill(path); } else { const d = dark(c); if (d > .16) { this.g.fillStyle = `rgba(66,62,68,${d ** 1.4 * .72 * a})`; this.g.fill(path); } else { this.clear(path); } } }
  shine(path, a = .55) { if (this.ink) { this.g.fillStyle = `rgba(255,253,246,${a})`; this.g.fill(path); } else this.dab(path, '#ffffff', a); }
  /** Soft colour let into wet paper; `on` keeps it to what is already painted. */
  mist(x, y, rx, ry, c, a, on = false) { const g = this.g; if (!this.ink) { a *= .42; c = '#5a5458'; } g.save(); if (on) g.globalCompositeOperation = 'source-atop'; g.translate(x, y); g.scale(rx, ry); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, rgba(c, a)); f.addColorStop(.55, rgba(c, a * .55)); f.addColorStop(1, rgba(c, 0)); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore(); }
}

/** A long shape along a line, W(t) half-wide: caterpillars, leaves, stems. F(t, v) is a place on it: t runs along, v
 *  from -1 (right of the way it goes) to 1 (left of it), so stripes, spots and veins follow every bend. */
function ribbon(pts, W) {
  const q = trace(pts, 14), D = [0]; for (let k = 1; k < q.length; k++) D.push(D[k - 1] + hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1])); const L = D[D.length - 1], N = 72, M = []; let i = 0;
  for (let k = 0; k <= N; k++) { const d = L * k / N; while (i < D.length - 2 && D[i + 1] < d) i++; const u = (d - D[i]) / (D[i + 1] - D[i] || 1); M.push([q[i][0] + (q[i + 1][0] - q[i][0]) * u, q[i][1] + (q[i + 1][1] - q[i][1]) * u]); }
  const ang = M.map((_, k) => { const a = M[max(0, k - 2)], b = M[min(N, k + 2)]; return atan2(b[1] - a[1], b[0] - a[0]); }), A = (t) => ang[max(0, min(N, Math.round(t * N)))];
  const F = (t, v) => { const f = max(0, min(N - .001, t * N)), n = f | 0, a = A(t), w = W(max(0, min(1, t))) * v; return [M[n][0] + (M[n + 1][0] - M[n][0]) * (f - n) - sin(a) * w, M[n][1] + (M[n + 1][1] - M[n][1]) * (f - n) + cos(a) * w]; };
  const side = (v, a = 0, b = 1, n = 40) => Array.from({ length: n + 1 }, (_, k) => F(a + (b - a) * k / n, v));
  return { F, A, L, W, side, band: (t0, t1, v0 = -1.2, v1 = 1.2, bow = 0) => { const o = []; for (let k = 0; k <= 6; k++) { const v = v0 + (v1 - v0) * k / 6; o.push(F(t0 + bow * (1 - v * v), v)); } for (let k = 6; k >= 0; k--) { const v = v0 + (v1 - v0) * k / 6; o.push(F(t1 + bow * (1 - v * v), v)); } return poly(o); }, all: () => [...side(1), ...side(-1).reverse()] };
}
const every = (l, n) => l.filter((_, k) => k % n === 0);

// ---- plants and places: quiet, so that the animal stays first ----
/** A leaf. Profiles are [where it is widest, how blunt]. teeth: size of the saw edge. */
function leaf(p, pts, wide, c, { peak = .4, blunt = .75, veins = 7, rib = mix(c, '#fffbe0', .55), teeth = 0, wave = 0, w = 1, m = .018, slant = .16, under = 0, eaten } = {}) {
  const G = peak, prof = (t) => wide * (t < G ? sin(t / G * PI / 2) ** blunt : cos((t - G) / (1 - G) * PI / 2) ** blunt), R = ribbon(pts, (t) => max(.0008, prof(t))), n = teeth ? 34 : 18, gone = eaten && eaten.some((e) => e[0] > .8), end = gone ? .77 : 1;   // gone: eaten back from the tip
  const edge = (s) => Array.from({ length: n + 1 }, (_, k) => R.F(k / n * end, s * (1 + (teeth && k && k < n ? (k % 2 ? teeth : -teeth) : 0) + wave * sin(k * 1.9 + s)))), cut = gone ? Array.from({ length: 25 }, (_, k) => { const v = 1 - k / 12; return R.F(end + .07 * (1 - abs(cos(v * PI)) ** .7), v); }) : [], all = [...edge(1), ...cut, ...edge(-1).reverse().slice(gone ? 0 : 1, -1)], o = teeth || gone ? poly(all) : area(all);
  p.clear(o); p.tint(o, c, p.ink ? .88 : .6); p.clip(o, () => {
    p.tint(R.band(0, 1, -1.3, 0), mix(c, '#24405a', .5), .2 + under); p.round(o, c, m);
    for (let k = 1; k <= veins; k++) for (const s of [-1, 1]) { const t = k / (veins + 1.4) * .92; p.pen([R.F(t, 0), R.F(t + slant * .5, .42 * s), R.F(min(.99, t + slant), .97 * s)], .8, p.ink ? rib : INK, p.ink ? .8 : .5); if (p.ink) p.pen([R.F(t + .012, 0), R.F(t + slant * .5 + .012, .42 * s), R.F(min(.99, t + slant + .012), .95 * s)], .4, mix(c, '#1b2a20', .6), .45); }
    p.pen(R.side(0, 0, .98, 8), 2.6, p.ink ? rib : INK, p.ink ? .95 : .7, { lift: .8 }); if (p.ink) p.pen(R.side(-.03, 0, .98, 8), .6, mix(c, '#1b2a20', .65), .6);
  });
  p.pen(teeth ? all : every(all, 1), w * .95, INK, .82, { closed: true }); if (gone) p.clip(o, () => p.pen(cut, 3.4, mix(c, '#5a4020', .55), .95, { lift: 0 }));
  if (eaten) for (const [t, v, r] of eaten) if (t <= .8) bite(p, R, t, v, r, c); return R;
}
/** A hole or a missing bite: shows bare paper, with a thin browned rim. */
function bite(p, R, t, v, r, c) { const [x, y] = R.F(t, v), pts = Array.from({ length: 9 }, (_, k) => { const a = k / 9 * 2 * PI, q = r * p.u(.75, 1.15); return [x + cos(a) * q, y + sin(a) * q]; }), o = area(pts); p.clip(poly(R.all()), () => p.pen(pts, 3.2, mix(c, '#5a4020', .55), .95, { closed: true, lift: 0 })); p.clear(o); }
function stem(p, pts, w0, w1, c, o = {}) { const R = ribbon(pts, (t) => (w0 + (w1 - w0) * t) / 2), all = every(R.all(), 4); p.form(all, c, { m: w0 * .5, w: .9, ...o }); return R; }
/** A woody twig with fine grain and pale specks. */
function twig(p, pts, w0, w1, c = '#7a5540') { const R = stem(p, pts, w0, w1, c, { w: 1.1 }), o = area(every(R.all(), 4)); p.clip(o, () => { for (let k = 0; k < 5; k++) { const v = -.7 + k * .35; p.pen(R.side(v, p.u(0, .3), p.u(.6, 1), 8), .5, mix(c, INK, .6), .5); } for (let k = 0; k < 26; k++) { const [x, y] = R.F(p.r(), p.j(.8)); p.dab(oval(x, y, .005, .0035, R.A(.5)), mix(c, '#fff0d8', .6), .85); } }); return R; }
/** Dill or wild carrot: threads that fork and fork again. */
function dill(p, x, y, a, l, c = '#7da44a', deep = 0) {
  const e = [x + cos(a) * l, y + sin(a) * l], n = deep ? 5 : 7; p.pen([[x, y], [x + cos(a + .06) * l * .5, y + sin(a + .06) * l * .5], e], deep ? 1.1 : 1.7, p.ink ? mix(c, '#2a4020', .35) : INK, .85);
  for (let k = 1; k <= n; k++) for (const s of [-1, 1]) { const t = k / n, l2 = l * (deep ? .42 : .44) * (1.12 - t * .75), b = a + s * (.75 - t * .35) + p.j(.1), q = [x + (e[0] - x) * t, y + (e[1] - y) * t]; if (!deep) dill(p, ...q, b, l2, k % 2 ? c : mix(c, '#c4d86a', .4), 1); else p.hair(...q, b, l2 * 1.25, k % 2 ? c : mix(c, '#33501f', .35), 1.15, p.j(.3), .95); }
}
/** Grass blades from a line of ground. */
function grass(p, x0, x1, y, n, h, cs = ['#8fb060', '#7ea355', '#a9bf6c']) { for (let k = 0; k < n; k++) { const x = p.u(x0, x1), l = h * p.u(.5, 1.1), t = p.j(.35) * l, pts = [[x, y], [x + t * .3, y + l * .55], [x + t, y + l]], R = ribbon(pts, (q) => .0062 * (1 - q) ** .6 + .0006); const all = every(R.all(), 8); p.tint(area(all), cs[k % cs.length], .85); p.pen(pts, .7, mix(cs[k % cs.length], INK, .6), .75); } }
/** The ground cut open, in leaf rather than snow. `y`: its surface. */
function soil(p, y = .22, c = '#8f6b4a') {
  grass(p, -.44, .44, y - .01, 26, .16); const top = [[-.5, y], [-.3, y + .012], [-.1, y - .006], [.1, y + .01], [.3, y - .004], [.5, y + .006]], o = area([...top, [.5, y - .28], [.44, y - .55], [.26, y - .67], [.02, y - .71], [-.24, y - .68], [-.43, y - .54], [-.5, y - .26]]); p.clear(o); p.tint(o, c, .72);
  p.clip(o, () => { p.tint(area([...top, [.55, y - .1], [.2, y - .13], [-.15, y - .09], [-.55, y - .13]]), '#54402f', .6);
    for (let k = 0; k < 60; k++) p.dab(oval(p.j(.5), y - .06 - p.r() * .62, p.u(.004, .01), p.u(.003, .006), p.j(1)), k % 3 ? '#5a4231' : '#d0b48c', .6);
    for (const [x, v, r] of [[-.4, .25, .032], [.42, .36, .036], [-.36, .52, .036], [.33, .56, .026], [.43, .15, .02]]) p.ball(x, y - v, r * 1.3, r, '#b9aa98', { rot: p.j(.5), w: .8 });
    for (const x of [-.42, -.24, -.02, .2, .38]) { const s = p.j(.05); p.pen([[x, y], [x + s, y - .09], [x + s * 1.6, y - .2]], .8, '#dcc394', .85); p.pen([[x + s, y - .09], [x + s + .04, y - .14]], .6, '#dcc394', .8); } });
  for (let k = 0; k < 3; k++) p.pen(top.map(([x, v]) => [x, v - k * .004]), .7, INK, .5); return o;
}
/** A hollow in the soil. */
function room(p, x, y, rx, ry, rot = 0, c = '#54402f') { const o = p.ball(x, y, rx, ry, c, { rot, w: 1.1, m: 0, a: .85 }); p.clip(o, () => { p.mist(x, y + ry * .7, rx * 1.2, ry, '#1d1410', .6, true); for (let k = 0; k < 5; k++) p.pen([[x - rx * .9, y - ry * (.35 + k * .1)], [x, y - ry * (.84 + k * .05)], [x + rx * .9, y - ry * (.35 + k * .1)]], .5, '#c9a27a', .4); }); return o; }
/** Still water in summer: surface, weeds, mud. `top`: height of the surface. */
function pond(p, top = .3, mud = -.24) {
  const o = area([[-.5, top], [-.2, top + .006], [.2, top - .004], [.5, top + .004], [.51, 0], [.45, -.34], [.26, -.47], [-.06, -.5], [-.36, -.44], [-.5, -.2]]); p.tint(o, '#9cc0b4', .62);
  p.clip(o, () => { p.tint(area([[-.6, .06], [0, .02], [.6, .08], [.6, -.6], [-.6, -.6]]), '#5f8a80', .4);
    for (const [x, h, s] of [[-.43, .5, .05], [-.33, .36, -.04], [.37, .44, .05], [.45, .54, -.04], [.28, .26, .03]]) { const P = (t) => [x + s * sin(t * 3), mud - .02 + h * t]; p.pen([P(0), P(.35), P(.7), P(1)], 1.1, '#56703a', .8); for (let k = 1; k < 11; k++) for (const d of [-1, 1]) p.hair(...P(k / 11), PI / 2 - d * 1.05, .05 * (1.1 - k / 16), k % 2 ? '#6d8a46' : '#8aa658', .9, d * .5); }
    const m = area([[-.6, mud - .02], [-.3, mud + .02], [0, mud - .012], [.3, mud + .024], [.6, mud - .01], [.6, -.6], [-.6, -.6]]); p.clear(m); p.tint(m, '#84705a', .85); p.pen([[-.5, mud - .01], [-.3, mud + .02], [0, mud - .012], [.3, mud + .024], [.5, mud]], .8, INK, .6);
    for (let k = 0; k < 60; k++) p.dab(oval(p.j(.5), mud - .03 - p.r() * .24, p.u(.005, .013), .004, p.j(.5)), k % 3 ? '#4f4032' : '#bfa67e', .6); });
  for (let k = 0; k < 9; k++) { const x = -.46 + k * .11; p.pen([[x, top - .012 - (k % 3) * .008], [x + .045, top - .005 - (k % 3) * .008], [x + .09, top - .012 - (k % 3) * .008]], .7, '#4d7a80', .75); }
  return () => { const v = area([[-.5, top], [0, top], [.5, top], [.5, -.3], [-.5, -.3]]); if (p.ink) p.mist(0, 0, .5, .34, '#bfe0d4', .16, true); return v; };   // a veil of water over what lies in it
}
/** Bark, close up. */
function bark(p, c = '#93806e', x0 = -.4, x1 = .4) {
  const o = area([[x0, .47], [(x0 + x1) / 2, .5], [x1, .47], [x1 + .02, .15], [x1 - .01, -.2], [x1 + .01, -.47], [(x0 + x1) / 2, -.5], [x0, -.48], [x0 - .02, -.1], [x0 + .01, .2]]); p.tint(o, c, .66);
  p.clip(o, () => { for (let k = 0; k < (x1 - x0) / .075; k++) { let y = .58 + p.j(.05); while (y > -.56) { const l = p.u(.16, .34), w = p.u(.02, .032), x = x0 + .04 + k * .078 + p.j(.008), q = [[x, y], [x + w, y - l * .3], [x + w * .85, y - l * .75], [x, y - l], [x - w, y - l * .7], [x - w * .8, y - l * .25]]; p.tint(area(q), k % 2 ? mix(c, '#fff4e0', .28) : mix(c, '#4a3a34', .22), .55); p.pen(q, .7, INK, .5, { closed: true }); p.pen([[x + p.j(.01), y - l * .2], [x + p.j(.012), y - l * .7]], .5, INK, .35); y -= l + .01; } }
    for (let k = 0; k < 12; k++) p.dab(oval(p.u(x0, x1), p.j(.5), p.u(.01, .026), p.u(.008, .014)), k % 2 ? '#a9b48a' : '#c8cba8', .42); }); return o;
}
/** A magnifying glass drawn in the margin: a ring joined by a line to the spot it enlarges. Used for eggs, so that they
 *  are shown both at their true size on the plant and close enough to know. */
function lens(p, x, y, r, to, fn, c = '#eef0d4') {
  const d = atan2(to[1] - y, to[0] - x); p.pen([[x + cos(d) * r, y + sin(d) * r], to], .8, INK, .7, { lift: 0 }); p.pen(Array.from({ length: 8 }, (_, k) => [to[0] + cos(k / 8 * 2 * PI) * .026, to[1] + sin(k / 8 * 2 * PI) * .026]), .7, INK, .7, { closed: true });
  const o = oval(x, y, r); p.clear(o); if (p.ink) p.tint(o, c, .5); p.clip(o, () => p.at(x, y, r, 0, fn)); const ring = (q) => Array.from({ length: 12 }, (_, k) => [x + cos(k / 6 * PI) * q, y + sin(k / 6 * PI) * q]); p.pen(ring(r), 1.25, INK, .9, { closed: true }); p.pen(ring(r + .012), .6, INK, .5, { closed: true });
}
/** The surface an egg stands on inside the lens: a piece of leaf with a few veins. */
function ground(p, c, y = -.42) { const o = area([[-1.2, y], [-.4, y + .05], [.4, y - .02], [1.2, y + .05], [1.2, -1.3], [-1.2, -1.3]]); p.tint(o, c, .85); p.clip(o, () => { for (const x of [-.7, -.1, .5]) p.pen([[x, -1.1], [x + .12, -.75], [x + .34, y]], 1, p.ink ? mix(c, '#fffbe0', .5) : INK, .7); }); p.pen([[-1.2, y], [-.4, y + .05], [.4, y - .02], [1.2, y + .05]], 1, INK, .85); }

// ---- caterpillars ----
/** A caterpillar along `pts`, tail first. Its back is on the left of the way it goes, unless `top` (seen from above).
 *  Every one is built the same way as the real thing: thirteen rings, true legs on the first three, soft legs on the
 *  sixth to ninth and the last. `skin(R, T, p)` paints the pattern; T(n) is the middle of ring n (1 is behind the head). */
function crawler(p, pts, wide, c, { skin, head = '#4a3a30', headR = .74, top = false, bump = .09, shape = (t) => 1, foot = mix(c, '#4a3a30', .3), claw = '#2a2024', over, hump = 0, face } = {}) {
  const T = (n) => 1 - (n - .5) / 13, W = (t) => wide * (.5 + .5 * min(1, t / .16) ** .7) * (1 - .24 * max(0, (t - .72) / .28) ** 1.4) * shape(t) * (1 + bump * (abs(sin(PI * 13 * t)) ** .7 - .6)), R = ribbon(pts, W), S = (n, v) => R.F(T(n), v);
  if (!top) for (const n of [13, 9, 8, 7, 6]) { const [x, y] = S(n, -.72), a = R.A(T(n)) - PI / 2, w = wide * .34, l = wide * .72, q = (s, d) => [x + cos(a) * d - sin(a) * s, y + sin(a) * d + cos(a) * s]; p.form([q(-w, 0), q(-w * .85, l * .7), q(-w * .95, l), q(w * .95, l), q(w * .85, l * .7), q(w, 0)], foot, { m: wide * .2 * p.k, w: .8 }); }
  if (!top) for (const n of [1, 2, 3]) { const [x, y] = S(n, -.75), a = R.A(T(n)) - PI / 2 + .25, l = wide * .62; p.pen([[x, y], [x + cos(a) * l * .6, y + sin(a) * l * .6], [x + cos(a + .5) * l, y + sin(a + .5) * l]], 2.4, claw, .95, { lift: .8 }); }
  const all = R.all(), o = poly(all); p.clear(o); p.tint(o, c); p.clip(o, () => { if (skin) skin(R, T, S, p); });
  p.clip(o, () => { for (let n = 1; n < 13; n++) { const t = 1 - n / 13; p.pen([R.F(t + .004, -1), R.F(t - .008, -.3), R.F(t - .008, .3), R.F(t + .004, 1)], .75, mix(c, INK, .75), .5); } }); p.round(o, c, wide * .55 * p.k, .8); p.pen(every(all, 2), 1.1 * min(1, wide / .05) ** .6, INK, .9, { closed: true });
  if (over) over(R, T, S, p);
  const [hx, hy] = R.F(1, top ? 0 : -.12), a = R.A(1), r = wide * headR; p.at(hx + cos(a) * r * .5, hy + sin(a) * r * .5, r, a, () => { if (face) return face(p); p.ball(0, 0, .86, 1, head, { m: .4 * r, w: 2 }); if (top) { p.pen([[-.8, 0], [.2, 0], [.8, 0]], .7, INK, .6); } else { for (let k = 0; k < 5; k++) p.dab(oval(.42 + .12 * sin(k * 1.2), -.36 + k * .1, .055), '#120e10'); p.pen([[.55, -.62], [.85, -.8]], 1, INK, .9); } p.shine(oval(-.2, .45, .2, .1), .28); if (!top) p.pen([[.2, .8], [.12, .1], [.3, -.6]], 1.2, INK, .4); });
  return R;
}
/** Dots, one per ring, at height v. */
const dots = (p, S, v, r, c, ns = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) => { for (const n of ns) p.dab(oval(...S(n, v), r), c); };
/** A branching or plain spine standing on ring n at height v. */
function spine(p, R, S, T, n, v, l, c = INK, w = 1.5, twigs = 0) { const [x, y] = S(n, v), a = R.A(T(n)) + PI / 2 * (v >= 0 ? 1 - (1 - abs(v)) * .7 : -1 + (1 - abs(v)) * .7) + (n > 10 ? .3 : n < 4 ? -.25 : 0); p.pen([[x, y], [x + cos(a) * l * .5, y + sin(a) * l * .5], [x + cos(a) * l, y + sin(a) * l]], w, c, .95, { lift: .9 }); for (let k = 1; k <= twigs; k++) for (const s of [-1, 1]) p.hair(x + cos(a) * l * k / (twigs + 1), y + sin(a) * l * k / (twigs + 1), a + s * .8, l * .32, c, .8); return [x + cos(a) * l, y + sin(a) * l]; }

// ---- chrysalises, cocoons and fresh wings ----
/** A chrysalis hung by its tail: frame of 1 unit, tail at the top (0, .5), head at the bottom. */
const HANG = {
  monarch(p) {
    const pts = [[0, .47], [.09, .43], [.2, .3], [.24, .2], [.235, .08], [.21, -.14], [.14, -.36], [.05, -.47], [-.05, -.47], [-.15, -.36], [-.22, -.14], [-.245, .08], [-.245, .2], [-.2, .3], [-.09, .43]], c = '#8fcf9c', o = p.form(pts, c, { m: .05, w: 1.2 });
    p.clip(o, () => { p.mist(-.1, .12, .1, .3, '#effbe2', .6, true); for (let k = 0; k < 3; k++) p.pen([[-.2, .36 - k * .05], [0, .33 - k * .05], [.2, .36 - k * .05]], .7, '#3f7f5c', .5); p.pen([[-.2, .02], [-.08, -.12], [-.04, -.44]], .8, '#3f7f5c', .55); p.pen([[.2, .02], [.09, -.12], [.05, -.44]], .8, '#3f7f5c', .55); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.pen([[.21 * s, -.02 - k * .05], [(.13 - k * .02) * s, -.14 - k * .05], [(.09 - k * .01) * s, -.4]], .5, '#3f7f5c', .4);
      p.pen([[-.26, .235], [-.12, .205], [0, .198], [.12, .205], [.26, .235]], 3.6, '#241f22', .95, { lift: 0 }); });
    for (let k = 0; k < 11; k++) { const x = -.22 + k * .044, y = .222 + (x * x) * .45 - .012; p.dab(oval(x, y + .016, .013, .012), '#e9b93a'); p.shine(oval(x - .003, y + .02, .004), .9); }
    for (const [x, y] of [[-.12, -.33], [.11, -.33], [-.05, -.42], [.05, -.42], [-.17, -.08], [.17, -.08]]) { p.dab(oval(x, y, .014), '#e9b93a'); p.shine(oval(x - .003, y + .004, .005), .9); }
    p.shine(ell(-.13, .02, .025, .16, -.05), .6);
  },
  cloak(p) {
    const pts = [[0, .5], [.05, .42], [.1, .34], [.17, .28], [.15, .2], [.22, .12], [.17, .04], [.2, -.03], [.1, -.02], [.14, -.14], [.24, -.18], [.15, -.26], [.13, -.38], [.1, -.5], [.05, -.39], [-.04, -.4], [-.09, -.5], [-.12, -.36], [-.16, -.2], [-.17, 0], [-.14, .2], [-.08, .36], [-.03, .44]], c = '#b39a86', o = p.form(pts, c, { m: .045, w: 1.2 });
    p.clip(o, () => { p.pen([[-.16, .02], [-.02, -.06], [.05, -.36]], 1, INK, .6); for (let k = 0; k < 4; k++) p.pen([[-.13 + k * .025, -.02], [-.07 + k * .03, -.18], [-.02 + k * .02, -.36]], .6, INK, .45); for (let k = 0; k < 7; k++) p.pen([[-.17, .38 - k * .055], [0, .35 - k * .055], [.2, .38 - k * .055]], .7, INK, .5); for (let k = 0; k < 40; k++) p.dab(oval(p.j(.2), p.j(.45), .008, .006), '#6f5a4c', .7); p.mist(-.08, .1, .08, .3, '#e8dccb', .5, true); });
    for (const [x, y] of [[.17, .28], [.22, .12], [.2, -.03], [.24, -.18]]) p.dab(oval(x - .008, y, .018, .012), '#c4573c');
  },
  viceroy(p) {
    const pts = [[0, .48], [.05, .4], [.12, .32], [.17, .2], [.15, .1], [.25, .06], [.33, -.03], [.28, -.12], [.14, -.1], [.16, -.24], [.12, -.38], [.03, -.47], [-.07, -.4], [-.15, -.22], [-.17, 0], [-.13, .2], [-.06, .38]], c = '#6d543f', o = p.form(pts, c, { m: .045, w: 1.2 });   // the round keel on its back is the family's mark
    p.clip(o, () => { p.tint(area([[-.2, .12], [.2, .06], [.2, .2], [.1, .5], [-.1, .5]]), '#e9dcc6', .85); p.tint(area([[-.2, -.14], [-.06, -.12], [-.02, -.5], [-.2, -.5]]), '#cdb595', .7); for (let k = 0; k < 6; k++) p.pen([[-.17, .36 - k * .055], [0, .33 - k * .055], [.2, .36 - k * .055]], .7, INK, .5); p.pen([[-.16, .03], [.0, -.08], [.05, -.42]], 1, INK, .6); for (let k = 0; k < 3; k++) p.pen([[-.12 + k * .03, -.04], [-.06 + k * .025, -.2], [-.01 + k * .015, -.4]], .6, INK, .45); for (let k = 0; k < 24; k++) p.dab(oval(p.j(.18), p.j(.45), .012, .008), k % 2 ? '#3f2e24' : '#f2e8d4', .7); });
    p.shine(ell(.2, .02, .06, .014, -.4), .5);
  },
};
const silk = (p, x, y, r = .03) => { p.ball(x, y, r * 1.4, r * .8, '#f6eed8', { w: .7, m: .004 }); for (let k = 0; k < 12; k++) p.hair(x + p.j(r * 1.3), y + p.j(r * .5), p.u(0, 6.28), r * .9, '#a89878', .6); };
const hang = (p, kind, x, y, s, rot = 0) => { silk(p, x, y + .01, .026); p.at(x, y - s * .5, s, rot, () => { p.pen([[0, .54], [0, .46]], 3.4, '#1d1a1e'); HANG[kind](p); }); };

/** A chrysalis held upright by its tail and a thread around the waist; frame of 1 unit, tail at -x, back on +y. */
function slung(p, { c, wing = mix(c, '#fff3c8', .25), line = mix(c, INK, .6), spots, kind = 'tail' }) {
  const pts = kind === 'white' ? [[-.46, -.03], [-.36, .05], [-.2, .08], [-.12, .16], [-.02, .1], [.1, .18], [.2, .1], [.36, .06], [.5, .02], [.38, -.06], [.2, -.12], [0, -.13], [-.2, -.1], [-.36, -.08]]
    : [[-.47, -.05], [-.4, .05], [-.22, .13], [-.02, .125], [.09, .17], [.19, .12], [.34, .14], [.49, .14], [.42, .03], [.46, -.08], [.3, -.12], [.1, -.17], [-.14, -.15], [-.34, -.11]], o = p.form(pts, c, { m: .045, w: 1.25 });
  p.clip(o, () => { for (let k = 0; k < 6; k++) { const x = -.38 + k * .065; p.pen([[x, .2], [x + .02, 0], [x, -.2]], .8, line, .6); if (spots) { p.dab(oval(x + .03, .07, .014, .011), spots); p.dab(oval(x + .03, -.0, .009), spots, .8); } }
    const w = [[.34, .0], [.12, .035], [-.05, -.03], [-.11, -.12], [.06, -.2], [.32, -.14]]; p.tint(area(w), wing, .55); p.pen(w, .9, line, .8, { closed: true }); for (let k = 0; k < 4; k++) p.pen([[.27, -.03 - k * .024], [.1, -.02 - k * .034], [-.05, -.07 - k * .02]], .5, line, .55); p.pen([[.42, .02], [.2, .07], [.0, .08]], .8, line, .7); p.mist(-.05, .1, .3, .05, '#fffbe8', .5, true); });
}
/** The thread, and the pad of silk at its tail. */
const sling = (p, x, y, s, rot, o) => { const P = (a, b) => [x + (cos(rot) * a - sin(rot) * b) * s, y + (sin(rot) * a + cos(rot) * b) * s]; silk(p, ...P(-.48, -.05), .024); p.at(x, y, s, rot, () => slung(p, o)); return P; };
const thread = (p, a, b, c) => { p.pen([a, b, c], 1.7, p.ink ? '#fffaf0' : INK, 1, { lift: 0 }); if (p.ink) p.pen([a, b, c].map(([x, y]) => [x, y - .006]), .6, INK, .7, { lift: 0 }); };

const cast = (name) => CAST.find((s) => s.name === name);
/** Any picture from insects.js, laid down in the present frame. */
const lay = (p, pic) => { const b = pic.box; p.g.save(); p.g.scale(1, -1); p.g.drawImage(pic.canvas, b.x, -(b.y + b.h), b.w, b.h); p.g.restore(); };
/** A butterfly or moth just out: the species' own wings, still short and hanging. s: size, droop: how far they hang. */
function fresh(p, name, x, y, s, rot = 0, droop = 1.12) {
  const sp = cast(name), W = wingPair(sp, p.ink), B = wingBody(sp, p.ink), sh = WINGS[sp.w];
  p.at(x, y, s, rot, () => { for (const d of [-1, 1]) { const g = p.g; g.save(); g.scale(d, 1); g.rotate(-droop); g.scale(.84, .66); p.clear(smooth(sh.H)); p.clear(smooth(sh.F)); lay(p, W); if (p.ink) { p.g.save(); p.g.clip(smooth(sh.F)); for (let k = 0; k < 5; k++) { p.g.strokeStyle = 'rgba(40,24,30,.16)'; p.g.lineWidth = .05; p.g.stroke(seg([.2 + k * .15, -.1], [.24 + k * .16, .2], [.2 + k * .17, .7])); } p.g.restore(); } g.restore(); }   // soft folds
    for (const d of [-1, 1]) for (const [a, l] of [[.6, .26], [.15, .24]]) p.pen([[.04 * d, .14], [(.04 + l * .6) * d, .16 + a * .16], [(.05 + l * .7) * d, .2 + a * .4]], 1.3, '#2a2024'); lay(p, B); });
}
/** Any six-legged thing from insects.js without its wings, seen from above. */
function beast(p, sp, x, y, s, rot, folded = '#cfd0c8') {
  p.at(x, y, s, rot, () => { p.rub = true; KIT[sp.k](p, sp); p.rub = false; KIT[sp.k](p, sp);
    if (sp.k === 'bee') for (const d of [-1, 1]) { const w = [[.08 * d, .3], [.2 * d, .16], [.27 * d, -.22], [.18 * d, -.54], [.1 * d, -.36], [.06 * d, 0]]; if (p.ink) p.tint(area(w), folded, .3); p.pen(w, .8, INK, .8, { closed: true }); p.pen([[.08 * d, .26], [.15 * d, -.05], [.17 * d, -.44]], .6, INK, .6); } });
}

// ---- the plants each one needs ----
const MILK = '#8db878', CHERRY = '#7fa650', WILLOW = '#93b55a', CABB = '#9dc0a4', BIRCH = '#8fb553';
const milkleaf = (p, pts, w = .17, o = {}) => leaf(p, pts, w, MILK, { peak: .45, blunt: .7, veins: 9, rib: '#ead9c4', slant: .1, ...o });
const cherryleaf = (p, pts, w = .13, o = {}) => leaf(p, pts, w, CHERRY, { peak: .42, blunt: .8, veins: 8, teeth: .035, ...o });
const willowleaf = (p, pts, w = .05, o = {}) => leaf(p, pts, w, WILLOW, { peak: .38, blunt: .9, veins: 9, slant: .14, ...o });
const birchleaf = (p, pts, w = .19, o = {}) => leaf(p, pts, w, BIRCH, { peak: .3, blunt: .95, veins: 7, teeth: .07, slant: .22, ...o });
const cabbage = (p, pts, w = .27, o = {}) => leaf(p, pts, w, CABB, { peak: .55, blunt: .55, veins: 6, wave: .07, rib: '#eef3dc', slant: .24, m: .026, ...o });
const milkstem = (p, x = .3) => { stem(p, [[x + .02, -.53], [x - .01, 0], [x + .02, .52]], .042, .03, '#a3bb7a'); };
const dillstem = (p, x = .16, fronds = 5) => { for (let k = 0; k < fronds; k++) { const y = -.42 + k * .2, s = k % 2 ? 1 : -1; dill(p, x, y, s > 0 ? .75 : PI - .75, .28); } stem(p, [[x + .01, -.53], [x - .008, 0], [x + .01, .52]], .03, .02, '#8fb35c'); };

// ---- eggs, each through the glass ----
const EGG = {
  monarch(p) { ground(p, MILK, -.5); const pts = [[-.27, -.52], [-.34, -.3], [-.35, -.02], [-.28, .28], [-.13, .52], [0, .6], [.13, .52], [.28, .28], [.35, -.02], [.34, -.3], [.27, -.52]], o = p.form(pts, '#f4ecc6', { m: .06, w: 1.3 }); p.clip(o, () => { for (let k = -6; k <= 6; k++) { const f = sin(k / 6.6 * PI / 2); p.pen([[f * .29, -.56], [f * .36, -.05], [f * .2, .42], [f * .03, .6]], .9, p.ink ? '#a58c4c' : INK, .75); } for (let r = 0; r < 15; r++) p.pen([[-.36, -.44 + r * .068], [0, -.48 + r * .068], [.36, -.44 + r * .068]], .4, p.ink ? '#a58c4c' : INK, .4); }); p.shine(ell(-.15, .08, .04, .2, -.12), .75); },
  globe: (c, leafc) => (p) => { ground(p, leafc, -.46); p.ball(0, -.02, .47, .45, c, { m: .08, w: 1.3 }); p.mist(-.14, .12, .2, .18, '#ffffff', .6, true); p.shine(oval(-.17, .17, .09, .06, -.5), .85); p.pen([[-.24, -.42], [0, -.47], [.24, -.42]], 1.2, INK, .6); },
  pitted(p) { ground(p, WILLOW, -.46); const o = p.ball(0, -.02, .46, .46, '#b9c98c', { m: .08, w: 1.3 }); p.clip(o, () => { for (let r = -5; r <= 5; r++) for (let k = -5; k <= 5; k++) { const a = k * .3 + (r & 1) * .15, b = r * .28, x = sin(a) * cos(b) * .46, y = sin(b) * .46 - .02, f = cos(a) * cos(b); if (f < .12) continue; p.dab(oval(x, y, .05 * f + .008, .05 * cos(b) + .006), '#7f9258', .75); p.pen([[x - .05 * f, y], [x, y + .048], [x + .05 * f, y]], .5, INK, .5); } }); for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; p.hair(cos(a) * .46, sin(a) * .46 - .02, a, .06, '#5f6b3c', .7); } p.mist(-.15, .15, .2, .2, '#fbffe6', .5, true); },   // honeycombed, with short hairs
  white(p) { ground(p, CABB, -.6); const pts = [[-.17, -.6], [-.24, -.35], [-.24, -.05], [-.17, .3], [-.07, .58], [0, .63], [.07, .58], [.17, .3], [.24, -.05], [.24, -.35], [.17, -.6]], o = p.form(pts, '#f0cf52', { m: .06, w: 1.3 }); p.clip(o, () => { for (let k = -3; k <= 3; k++) { const f = sin(k / 3.6 * PI / 2); p.pen([[f * .2, -.62], [f * .25, -.15], [f * .13, .4], [f * .04, .62]], 1.1, p.ink ? '#9c7a1c' : INK, .75); } for (let r = 0; r < 18; r++) p.pen([[-.25, -.54 + r * .062], [0, -.57 + r * .062], [.25, -.54 + r * .062]], .35, p.ink ? '#9c7a1c' : INK, .4); }); p.shine(ell(-.1, -.05, .025, .2, -.05), .8); },
  row: (c, speck, leafc, n = 4) => (p) => { ground(p, leafc, -.32); for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * .47, o = p.ball(x, -.12 + (k % 2) * .05, .255, .215, c, { m: .05, w: 1.2, rot: p.j(.2) }); p.clip(o, () => { for (let q = 0; q < 34; q++) p.dab(oval(x + p.j(.26), -.1 + p.j(.22), p.u(.012, .035), p.u(.01, .022), p.j(1)), speck, .75); p.mist(x - .07, .0, .1, .08, '#fffdf0', .6, true); }); } },
  patch: (c, leafc) => (p) => { ground(p, leafc, .5); for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) { const x = -.62 + k * .25 + (r % 2) * .125, y = .32 - r * .21; if (hypot(x, y + .08) > .74) continue; p.ball(x + p.j(.015), y + p.j(.015), .118, .112, c, { m: .02, w: .9 }); p.shine(oval(x - .035, y + .04, .03, .02), .8); } },
  stood(p) { ground(p, '#9dbb62', -.55); for (let r = 0; r < 3; r++) for (let k = 0; k < 6 - (r % 2); k++) { const x = -.6 + k * .24 + (r % 2) * .12, y = -.14 - r * .18, t = x * .1, pts = [[x - .08, y - .3], [x - .118, y - .05], [x - .095 + t, y + .18], [x + t, y + .28], [x + .095 + t, y + .18], [x + .115, y - .05], [x + .08, y - .3]]; p.form(pts, r === 1 ? '#f0c03c' : '#f3cb52', { m: .025, w: 1 }); p.shine(ell(x - .045 + t * .5, y + .08, .016, .09, -.05), .7); } },   // upright, like a pack of small lemons
  soil(p) { p.tint(area([[-1.2, 1.2], [1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]), '#6f5440', .8); for (let k = 0; k < 90; k++) p.dab(oval(p.j(1), p.j(1), p.u(.015, .06), p.u(.012, .04), p.j(1.5)), k % 3 ? '#4a3527' : '#a98a68', .65); for (const [x, y] of [[-.4, .2], [-.08, .34], [.27, .24], [-.24, -.12], [.1, -.04], [.42, -.12], [-.05, -.4], [.3, -.44], [-.46, -.4]]) { if (p.ink) p.mist(x, y, .24, .24, '#d8e878', .4); p.ball(x, y, .145, .14, '#f3ecca', { m: .035, w: 1 }); p.shine(oval(x - .045, y + .05, .035, .022), .85); } },
  pond(p) { p.tint(area([[-1.2, 1.2], [1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]), '#8fb5a4', .5); for (let k = 0; k < 7; k++) { const x = -.9 + k * .3; p.pen([[x, -1], [x + .16, -.3], [x - .06, .3], [x + .12, .95]], 1.6, '#6d8f4a', .7); } for (const [x, y, a] of [[-.42, .3, .4], [-.12, .42, -.3], [.2, .3, .9], [.46, .16, .1], [-.3, .02, -.5], [.02, .08, .5], [.3, -.12, -.2], [-.46, -.28, .7], [-.12, -.26, 0], [.14, -.44, .8]]) { p.ball(x, y, .19, .155, '#e9efd8', { rot: a, m: .01, w: .5, a: .55 }); p.ball(x, y, .115, .085, '#cfa765', { rot: a, m: .025, w: .9 }); p.shine(oval(x - .03, y + .03, .03, .015), .8); } },   // each in its own coat of jelly
};

// ---- young that are not caterpillars ----
/** A stout dragonfly nymph from above, head up, about 1 long. */
function nymph(p, c = '#8d7850', small = false) {
  for (const s of [-1, 1]) for (const [y, x, e] of [[.3, .3, .46], [.17, .37, .1], [.04, .33, -.3]]) { p.pen([[.08 * s, y], [x * .7 * s, y + (e > 0 ? .12 : .03)], [x * s, e * .85]], 3.4, mix(c, INK, .55), .95, { lift: .4 }); p.pen([[x * s, e * .85], [(x + .06) * s, e * 1.05]], 1.6, mix(c, INK, .55)); for (let k = 1; k < 6; k++) p.hair(x * (.4 + k * .1) * s, y + .06 * k / 5, .2 * s + (s < 0 ? PI : 0), .035, '#5a4a30', .5); }
  const ab = [[0, .1], [.14, .06], [.225, -.14], [.2, -.36], [.09, -.54], [.03, -.61], [-.03, -.61], [-.09, -.54], [-.2, -.36], [-.225, -.14], [-.14, .06]], o = p.form(ab, c, { m: .04, w: 1.2 });
  p.clip(o, () => { for (let k = 0; k < 8; k++) { const y = .0 - k * .072; p.pen([[-.24, y - .02], [0, y - .038], [.24, y - .02]], .9, INK, .6); p.dab(oval(0, y - .005, .035, .018), mix(c, '#3a2a18', .6), .8); for (const s of [-1, 1]) p.dab(oval(.12 * s, y - .005, .03, .014), mix(c, '#3a2a18', .45), .6); } });
  for (let k = 0; k < 46; k++) { const s = k % 2 ? 1 : -1, y = .02 - p.r() * .52; p.hair((.21 - abs(y + .18) * .25) * s, y, s > 0 ? -.4 : PI + .4, .05, '#6a5838', .5); }   // hairs that hold the silt
  if (!small) for (const s of [-1, 1]) for (const d of [1, 0]) p.form([[.03 * s, .2 - d * .02], [.115 * s, .16 - d * .02], [.13 * s, -.08 - d * .07], [.07 * s, -.17 - d * .06], [.025 * s, .02]], mix(c, '#3a2a18', .32 - d * .14), { m: .015, w: .9 });
  p.form([[0, .42], [.11, .39], [.145, .25], [.11, .1], [-.11, .1], [-.145, .25], [-.11, .39]], c, { m: .03, w: 1.1 }); p.pen([[-.05, .38], [-.05, .13]], .8, INK, .6); p.pen([[.05, .38], [.05, .13]], .8, INK, .6);
  p.form([[0, .6], [.08, .58], [.14, .5], [.1, .4], [-.1, .4], [-.14, .5], [-.08, .58]], mix(c, '#fff0d0', .1), { m: .025, w: 1.1 }); for (const s of [-1, 1]) { p.ball(.12 * s, .535, .042, .052, '#3a2a1e', { w: .8, m: .008 }); p.shine(oval(.11 * s, .555, .012), .8); p.pen([[.045 * s, .59], [.09 * s, .7]], .9); }
}
/** A cicada nymph from the side, head right, about 1 long. c: tan, or nearly white when newly hatched. */
function burrower(p, c = '#b98048', pads = true) {
  const d = mix(c, '#4a2a18', .45); for (const [x, a] of [[.02, -.42], [-.12, -.44]]) p.pen([[x + .08, -.1], [x + .14, -.28], [x + .02, a]], 3, d, .95, { lift: .4 });
  const ab = p.form([[.08, .2], [-.16, .23], [-.4, .14], [-.54, -.04], [-.42, -.16], [-.16, -.2], [.08, -.15]], c, { m: .05, w: 1.2 }); p.clip(ab, () => { for (let k = 0; k < 7; k++) p.pen([[-.46 + k * .075, .27], [-.41 + k * .075, .02], [-.45 + k * .075, -.25]], 1, INK, .65); });
  p.form([[.02, .21], [.16, .25], [.31, .18], [.33, -.04], [.24, -.16], [.04, -.16]], mix(c, '#7a4a24', .16), { m: .04, w: 1.2 }); if (pads) { p.form([[.12, .16], [0, .15], [-.2, .0], [-.17, -.1], [.04, -.05], [.13, .04]], mix(c, '#6a3c1e', .35), { m: .02, w: 1 }); p.pen([[.08, .1], [-.06, .03], [-.15, -.06]], .6, INK, .6); }
  p.form([[.28, .17], [.4, .16], [.48, .03], [.43, -.1], [.3, -.11]], c, { m: .03, w: 1.2 }); p.ball(.415, .08, .042, .048, pads ? '#2a1a16' : '#a8423a', { m: .008, w: .9 }); p.shine(oval(.402, .1, .013), .85); p.pen([[.46, .06], [.52, .14], [.58, .17]], .9); p.pen([[.42, -.08], [.4, -.2], [.36, -.28]], 1.6, d);
  p.form([[.25, -.05], [.36, -.21], [.5, -.19], [.55, -.08], [.44, -.08], [.36, -.07]], d, { m: .025, w: 1.1 }); p.form([[.5, -.19], [.61, -.02], [.63, .17], [.54, .07], [.46, -.08]], d, { m: .02, w: 1.1 }); for (const y of [-.03, .04]) p.pen([[.5, y], [.44, y + .045]], 2, mix(d, INK, .4)); p.shine(oval(-.14, .16, .15, .018, .12), .45);   // the digging arm
}
/** A young mantis from the side, walking right. pads: half grown. */
function mantling(p, c = '#b9a268', pads = false) {
  const d = mix(c, '#4a3a20', .5); for (const q of [[[.1, -.06], [.26, .06], [.38, -.4]], [[0, -.08], [-.1, .06], [-.02, -.4]], [[-.04, -.08], [-.3, .1], [-.44, -.4]]]) { p.pen(q.slice(0, 2), 2.6, INK, .85); p.pen(q.slice(1), 2, INK, .85); p.pen([q[2], [q[2][0] + .06, -.415]], 1.4, INK, .85); if (p.ink) { p.pen(q.slice(0, 2), 1.3, c, 1); p.pen(q.slice(1), .9, c, 1); } }
  p.form([[.1, -.02], [-.08, .02], [-.28, .06], [-.42, .18], [-.46, .3], [-.38, .27], [-.26, .0], [-.08, -.1], [.08, -.1]], c, { m: .025, w: 1 }); for (let k = 0; k < 5; k++) p.pen([[-.1 - k * .065, .03 + k * .025], [-.09 - k * .06, -.09 + k * .03]], .7, INK, .55);   // the tail curled up, as the young carry it
  if (pads) p.form([[.08, .02], [-.06, .05], [-.2, .02], [-.16, -.03], [.06, -.04]], mix(c, '#7fa850', .5), { m: .012, w: .9 });
  p.form([[.05, -.05], [.18, .13], [.33, .33], [.38, .31], [.27, .12], [.13, -.08]], c, { m: .02, w: 1 });
  p.form([[.31, .27], [.47, .14], [.6, .17], [.59, .22], [.47, .21], [.34, .32]], mix(c, '#8fae58', .25), { m: .015, w: 1 }); p.form([[.59, .22], [.54, .32], [.45, .4], [.43, .38], [.52, .27], [.57, .17]], mix(c, '#8fae58', .25), { m: .01, w: 1 }); for (let k = 0; k < 4; k++) p.pen([[.47 + k * .028, .205], [.475 + k * .028, .24]], .7);
  p.pen([[.39, .43], [.52, .58], [.7, .62]], .8, INK, .9, { lift: .8 }); p.pen([[.37, .44], [.44, .63], [.58, .72]], .8, INK, .9, { lift: .8 });
  p.form([[.29, .43], [.4, .45], [.47, .38], [.4, .32], [.35, .3], [.31, .36]], c, { m: .015, w: 1 }); p.ball(.325, .415, .032, .042, '#5f6a38', { m: .008, w: .8 }); p.shine(oval(.317, .43, .01), .8);
}
/** A young katydid from the side, facing right. */
function katyling(p, c = '#8cbc50', pads = false) {
  const d = mix(c, '#3f6a24', .5); p.pen([[.42, .18], [.2, .5], [-.3, .62], [-.72, .5]], .8, INK, .85, { lift: .7 }); p.pen([[.42, .18], [.5, .52], [.3, .78], [-.1, .9]], .8, INK, .85, { lift: .7 });
  for (const q of [[[.24, -.1], [.36, -.02], [.42, -.34]], [[.1, -.12], [.04, .02], [.02, -.36]]]) { p.pen(q.slice(0, 2), 2, d); p.pen(q.slice(1), 1.5, d); }
  const ab = p.form([[.12, .16], [-.08, .2], [-.3, .12], [-.44, -.02], [-.32, -.14], [-.1, -.19], [.14, -.14]], c, { m: .05, w: 1.15 }); p.clip(ab, () => { for (let k = 0; k < 7; k++) p.pen([[-.38 + k * .07, .2], [-.35 + k * .07, 0], [-.38 + k * .07, -.2]], .8, INK, .5); p.pen([[-.44, .02], [-.1, .14], [.12, .13]], 1.4, '#d9e08a', .7); }); p.pen([[-.42, -.02], [-.5, .06], [-.56, .16]], 2.4, d);   // the start of her egg blade
  if (pads) { const w = p.form([[.16, .2], [-.02, .25], [-.2, .18], [-.24, .06], [-.06, .02], [.12, .04]], mix(c, '#5f9a38', .5), { m: .025, w: 1 }); p.clip(w, () => { for (let k = 0; k < 4; k++) p.pen([[.12, .1 + k * .02], [-.06, .1 + k * .035], [-.22, .06 + k * .05]], .5, INK, .5); }); }
  p.form([[.08, .22], [.24, .23], [.34, .15], [.33, -.06], [.22, -.13], [.08, -.08]], mix(c, '#cfe08a', .2), { m: .03, w: 1.1 }); p.form([[.32, .18], [.42, .18], [.47, .06], [.42, -.09], [.34, -.07]], c, { m: .025, w: 1.1 }); p.ball(.41, .11, .028, .034, '#6a3a24', { m: .006, w: .8 });
  const f = p.form([[.08, -.12], [-.04, .1], [-.26, .36], [-.32, .37], [-.24, .12], [-.06, -.14]], c, { m: .025, w: 1.1 }); p.clip(f, () => { for (let k = 0; k < 6; k++) p.pen([[-.02 - k * .04, -.06 + k * .07], [-.1 - k * .035, .02 + k * .06]], .6, INK, .45); }); p.pen([[-.3, .37], [-.35, 0], [-.4, -.36]], 2, d); p.pen([[-.4, -.36], [-.29, -.38]], 1.5, d);
}
/** A lady beetle larva from above, head up, about 1 long. */
function alligator(p, grown) {
  const c = '#33323a', w = (k) => .1 + .1 * sin(PI * (k + 1.3) / 11.4); for (const s of [-1, 1]) for (const [y, e] of [[.32, .46], [.22, .2], [.12, -.02]]) { p.pen([[.08 * s, y], [.3 * s, y + (e - y) * .4 + .06], [.4 * s, e]], 2.8, '#1f1d22', .95, { lift: .4 }); }
  for (let k = 11; k >= 0; k--) { const y = .4 - k * .083, r = w(k), o = p.form([[-r, y], [-r * .9, y + .042], [0, y + .052], [r * .9, y + .042], [r, y], [r * .85, y - .045], [0, y - .05], [-r * .85, y - .045]], c, { m: .02, w: .9 });
    if (grown && k > 2 && k < 8) for (const s of [-1, 1]) { p.tint(oval(r * .62 * s, y, .055, .042), '#ec7a24', .95); if (k === 3) p.tint(oval(r * .2 * s, y, .05, .036), '#ec7a24', .95); }
    for (const x of [-.9, -.45, .45, .9]) { const a = PI / 2 - x * 1.5; for (const q of [-.35, 0, .35]) p.hair(r * x, y, a + q, grown ? .055 : .07, grown && k > 2 && k < 8 && abs(x) > .5 ? '#c4561a' : '#17151a', 1); } }
  p.ball(0, .48, .078, .056, '#1f1d22', { m: .012, w: 1 }); for (const s of [-1, 1]) p.pen([[.03 * s, .53], [.05 * s, .57]], 1);
}
/** A firefly larva from above: plates like roof tiles, head to the right. n: light at the tail. */
function glower(p, x, y, l, c = '#5f463c') {
  if (p.ink) { p.mist(x - l * .5, y, l * .5, l * .42, '#d6ec5a', .75); p.mist(x - l * .5, y, l * .24, l * .2, '#f2ffa0', .8); }
  const P = (t) => [x - l * .5 + t * l, y + sin(t * 5 + .4) * l * .05], n = 12; for (let k = 0; k < n; k++) { const t = k / (n - 1) * .92, [a, b] = P(t), w = l * .13 * (.55 + .55 * sin(PI * (t * .82 + .12))), h = l * .052; if (k > 7 && k < 11) for (const s of [-1, 1]) p.pen([[a, b + s * w * .7], [a + h * .8, b + s * w * 1.35], [a + h * 1.8, b + s * w * 1.55]], 1.8, '#c79a70');
    const o = p.form([[a - h, b - w * .9], [a - h * 1.15, b], [a - h, b + w * .9], [a + h * .8, b + w], [a + h * 1.05, b], [a + h * .8, b - w]], k < 2 ? '#e4ee78' : c, { m: .012, w: 1 }); if (k > 1) { for (const s of [-1, 1]) p.clip(o, () => p.dab(oval(a, b + s * w * .86, h * .9, w * .24), '#c99c80', .85)); p.pen([[a - h, b], [a + h, b]], .7, '#d9b79a', .9); } }
  const [a, b] = P(1); p.ball(a - l * .015, b, l * .05, l * .042, '#33241f', { m: .006, w: 1 }); for (const s of [-1, 1]) p.pen([[a + l * .02, b + s * l * .016], [a + l * .07, b + s * l * .04]], 1, '#c79a70');
}

// ---- bumble bee housekeeping ----
/** An old mouse nest: a ball of dry grass, open at the front. */
function mousenest(p) { p.mist(0, -.05, .55, .5, '#d9c08c', .5); for (let k = 0; k < 150; k++) { const a = k / 150 * 6.283 + p.j(.1), r = p.u(.34, .5), b = a + PI / 2 + p.j(.5), l = p.u(.07, .15); p.pen([[cos(a) * r - cos(b) * l, sin(a) * r * .92 - sin(b) * l], [cos(a) * r * 1.04, sin(a) * r * .96], [cos(a) * r + cos(b) * l, sin(a) * r * .92 + sin(b) * l]], .9, ['#b8954e', '#8f7038', '#d9bd7c', '#a5803f'][k % 4], .85); } const o = p.ball(0, -.02, .36, .33, '#6b5236', { m: 0, w: 0, a: .7 }); p.clip(o, () => p.mist(0, .22, .4, .2, '#2a1c12', .5, true)); }
const pot = (p, x, y, s, full = '#e0a53a') => { p.form([[x - .07 * s, y - .06 * s], [x - .095 * s, y], [x - .06 * s, y + .075 * s], [x + .06 * s, y + .075 * s], [x + .095 * s, y], [x + .07 * s, y - .06 * s], [x, y - .08 * s]], '#c99a4c', { w: 1.1 }); p.ball(x, y + .07 * s, .062 * s, .026 * s, '#7a5424', { m: 0, w: 1 }); p.ball(x, y + .062 * s, .048 * s, .016 * s, full, { m: 0, w: .5 }); p.shine(oval(x - .018 * s, y + .066 * s, .012 * s, .005 * s), .9); };
const cocoon = (p, x, y, s, open) => { p.form([[x - .05 * s, y - .06 * s], [x - .06 * s, y], [x - .045 * s, y + .07 * s], [x, y + .088 * s], [x + .045 * s, y + .07 * s], [x + .06 * s, y], [x + .05 * s, y - .06 * s], [x, y - .075 * s]], open ? '#d9b877' : '#efdca4', { w: 1, m: .014 }); if (open) { p.ball(x, y + .07 * s, .037 * s, .017 * s, '#7a5424', { m: 0, w: .9 }); if (open > 1) p.ball(x, y + .067 * s, .028 * s, .01 * s, '#e0a53a', { m: 0, w: .3 }); } else p.pen([[x - .03 * s, y - .04 * s], [x - .036 * s, y + .03 * s]], .5, '#b8954e', .7); };
const maggot = (p, x, y, s, a) => p.at(x, y, s, a, () => { for (let k = 0; k < 9; k++) { const t = -2.3 + k * .5, r = .3 * (.75 + .35 * sin(PI * (k + 1) / 10)); p.ball(cos(t) * .42, sin(t) * .42, r, r, '#f6ead0', { m: .012, w: .75 }); } });
const BUMBLE = 'Common Eastern Bumble Bee';

// ---- places used more than once ----
/** Butterflies out of a hanging chrysalis; out of a slung one; moths above their cocoon. */
const outHang = (p, name, tint, sz = .43, x = .1, y = .39) => { silk(p, x, y, .024); husk(p, x, y - .16, .34, -PI / 2, tint); fresh(p, name, -.05, -.0, sz); };
/** An empty chrysalis skin: pale, creased, open at the head. */
function husk(p, x, y, s, rot, c = '#e9e0c6') { p.at(x, y, s, rot, () => { const pts = [[-.46, 0], [-.36, .09], [-.14, .14], [.1, .16], [.3, .15], [.43, .17], [.33, .05], [.4, -.03], [.28, -.09], [.34, -.16], [.1, -.16], [-.14, -.14], [-.36, -.08]], o = p.form(pts, c, { m: .02, w: 1.1, a: .6 }); p.clip(o, () => { for (let k = 0; k < 6; k++) p.pen([[-.36 + k * .065, .18], [-.34 + k * .065, 0], [-.36 + k * .065, -.18]], .7, INK, .45); p.mist(.36, .02, .14, .14, '#4a3a2c', .5, true); p.pen([[.3, -.02], [.06, .02], [-.1, -.08]], .7, INK, .45); }); }); }
function outSling(p, name, st, shell, sz) { stem(p, [[.02, -.53], [.0, 0], [.03, .53]], .036, .028, st); husk(p, .1, -.27, .36, 1.35, shell); thread(p, [.02, -.24], [.12, -.23], [.165, -.27]); fresh(p, name, -.0, .12, sz); }
const willowtwig = (p, y = .3) => twig(p, [[-.52, y - .04], [-.2, y + .01], [.15, y + .02], [.52, y + .09]], .042, .03, '#96784a');
const litterleaf = (p, x, y, a, l, c) => leaf(p, [[x, y], [x + cos(a) * l * .5, y + sin(a) * l * .5 + .015], [x + cos(a) * l, y + sin(a) * l]], l * .24, c, { peak: .45, blunt: .8, veins: 7, rib: mix(c, '#4a2d1c', .5), teeth: .03 });
const plantain = (p, x, y, a, l, w = .1, o = {}) => leaf(p, [[x, y], [x + cos(a) * l * .5, y + sin(a) * l * .5 + .02], [x + cos(a) * l, y + sin(a) * l]], w, '#8aae5a', { peak: .5, blunt: .7, veins: 4, slant: .4, ...o });
const aphid = (p, x, y, s, a) => p.at(x, y, s, a, () => { for (const d of [-1, 1]) for (const e of [-.3, .1, .5]) p.hair(.2 * d, .1, PI / 2 - d * (1.5 - e), .8, '#4a6a2a', .7); p.ball(0, 0, .42, .6, '#b5cf6a', { m: .01, w: .8 }); for (const d of [-1, 1]) p.hair(.2 * d, -.4, -PI / 2 + d * .4, .3, INK, 1); });

// ---- the stages, species by species ----
const STAGES = {
  'Monarch': {
    egg(p) { milkstem(p, -.36); milkleaf(p, [[-.36, .36], [-.44, .1], [-.42, -.2]], .1); milkleaf(p, [[-.35, .1], [-.02, .36], [.46, .32]], .17, { under: .1 }); lens(p, .17, -.19, .31, [.1, .26], EGG.monarch); p.dab(oval(.1, .262, .008, .012), '#fff6d0'); p.pen([[.092, .256], [.1, .276], [.108, .256]], .6); },
    young1(p) { milkleaf(p, [[-.52, -.24], [-.1, .02], [.5, .26]], .25); const R = [[.02, .15], [.07, .09], [.05, .02], [-.01, -.01]]; p.pen(R, 5, p.ink ? '#fbf6ea' : INK, p.ink ? 1 : .3, { lift: 0 }); p.pen(R.map(([x, y]) => [x + .012, y]), .8, '#5a6a3a', .8); for (const [x, y] of [[.025, .15], [.07, .06], [.0, -.012]]) { p.ball(x, y, .013, .012, '#ffffff', { w: .8 }); }
      crawler(p, [[-.22, -.05], [-.13, -.022], [-.04, .012], [.03, .045]], .027, '#d9dcc0', { head: '#1d1a1e', headR: 1, skin: (R, T, S, p) => { for (let n = 1; n <= 13; n++) { p.dab(R.band(T(n) - .008, T(n) + .012), '#4a4a44', .55); p.dab(R.band(T(n) + .02, T(n) + .03), '#e6d267', .5); } } }); },
    young2(p) { milkstem(p, .36); milkleaf(p, [[.36, .22], [.44, .4], [.4, .54]], .07); milkleaf(p, [[.37, -.2], [.02, -.27], [-.5, -.16]], .19, { eaten: [[.9, .7, .05], [.8, .95, .05], [.98, .1, .05]] });
      crawler(p, [[.3, -.1], [.14, -.085], [-.05, -.075], [-.22, -.05], [-.33, .03]].map(([x, y]) => [-x, y]).map(([x, y]) => [x, y]), .088, '#f6f2da', { head: '#f3efd6', headR: .72, skin: TIGERED, foot: '#2a2528',
        over: (R, T, S, p) => { for (const [n, l] of [[2, .17], [11, .1]]) for (const d of [0, .03]) { const [x, y] = R.F(T(n) + d, .8), a = R.A(T(n)) + PI / 2 + (n === 2 ? -.35 : .35) + d * 6; p.pen([[x, y], [x + cos(a) * l * .5, y + sin(a) * l * .55], [x + cos(a - (n === 2 ? .35 : -.35)) * l, y + sin(a - (n === 2 ? .35 : -.35)) * l]], 3.6, '#231f22', .97, { lift: .75 }); } },
        face: MASK }); },
    hang(p) { milkleaf(p, [[-.5, .3], [-.06, .4], [.5, .34]], .15); silk(p, .06, .3, .034); crawler(p, [[.06, .27], [.09, .08], [.06, -.14], [-.03, -.29], [-.16, -.3], [-.22, -.19]], .078, '#f6f2da', { face: MASK, headR: .7, skin: TIGERED, foot: '#2a2528', over: (R, T, S, p) => { for (const [n, l] of [[2, .13], [11, .08]]) for (const d of [0, .03]) { const [x, y] = R.F(T(n) + d, .8), a = R.A(T(n)) + PI / 2 - (n === 2 ? .9 : -.6); p.pen([[x, y], [x + cos(a) * l * .5, y + sin(a) * l * .5], [x + cos(a - .5) * l, y + sin(a - .5) * l]], 3.2, '#231f22', .97, { lift: .75 }); } } }); },
    pupa(p) { milkleaf(p, [[-.5, .26], [-.1, .4], [.5, .4]], .15); hang(p, 'monarch', .04, .33, .72); },
    emerging(p) { milkleaf(p, [[-.5, .34], [-.06, .44], [.5, .38]], .12); outHang(p, 'Monarch', '#e6ece4', .46); },
  },
  'Black Swallowtail': {
    egg(p) { dillstem(p, -.3, 5); lens(p, .19, -.13, .32, [-.1, .16], EGG.globe('#f2e6a0', '#8fb35c')); p.dab(oval(-.1, .16, .01), '#f6e88a'); },
    young1(p) { dillstem(p, -.2, 4); stem(p, [[-.2, -.3], [.05, -.12], [.4, .16]], .022, .012, '#8fb35c'); crawler(p, [[-.09, -.12], [.02, -.045], [.13, .045], [.24, .14]], .058, '#2f2a2c', { head: '#1d1a1e', headR: .8, bump: .16, skin: (R, T, S, p) => { p.tint(R.band(T(8) - .02, T(6) + .03, -1.2, 1.2, .02), '#f6f1e2', 1); }, over: (R, T, S, p) => { for (let n = 1; n <= 13; n++) for (const v of [.85, .3]) { const c = n > 5 && n < 9 ? '#d9cfb8' : '#d9772c'; p.dab(oval(...S(n, v * .8), .008), c); spine(p, R, S, T, n, v, .03, '#1d1a1e', 1.2); } } }); },
    young2(p) { dillstem(p, .2, 6); crawler(p, [[.115, -.44], [.105, -.24], [.095, -.02], [.075, .18], [.04, .33]], .088, '#9ccb5e', { head: '#a9d068', headR: .74, skin: PARSLEY, foot: '#a9cf72', face: (p) => { const o = p.ball(0, 0, .86, 1, '#b2d673', { m: .02 }); p.clip(o, () => { for (const x of [-.3, .25]) p.pen([[x, .9], [x + .16, .2], [x, -.7]], 2.6, '#1d1a1e', .95); }); } }); },
    pupa(p) { dillstem(p, .16, 5); const P = sling(p, -.02, -.06, .74, 1.86, { c: '#a3c765', wing: '#c4dc84', spots: '#ecd35a' }); thread(p, [.15, .08], P(.06, -.2), P(.1, .19)); },
    pupabrown(p) { stem(p, [[.16, -.53], [.15, 0], [.18, .52]], .036, .026, '#b59660'); for (const [y, s] of [[.26, 1], [.36, -1]]) { stem(p, [[.17, y], [.17 + .1 * s, y + .12], [.17 + .16 * s, y + .18]], .016, .009, '#b59660'); for (let k = -3; k <= 3; k++) { const a = PI / 2 - s * .4 + k * .3, x = .17 + .16 * s, v = y + .18; p.hair(x, v, a, .1, '#8a6a3c', 1.1); p.dab(oval(x + cos(a) * .1, v + sin(a) * .1, .008, .011), '#7a5a34'); } } const P = sling(p, -.02, -.08, .74, 1.86, { c: '#9a7a54', wing: '#b8986c', spots: '#54402f' }); thread(p, [.15, .06], P(.06, -.2), P(.1, .19)); },
    emerging(p) { outSling(p, 'Black Swallowtail', '#a9a862', '#e2d8bd', .42); },
  },
  'Tiger Swallowtail': {
    egg(p) { twig(p, [[-.53, .32], [-.3, .4], [-.05, .5]], .034, .024, '#7a4a3c'); cherryleaf(p, [[-.36, .38], [-.4, .1], [-.3, -.22]], .1); cherryleaf(p, [[-.24, .42], [.08, .34], [.42, .14]], .14); lens(p, .16, -.2, .3, [.1, .33], EGG.globe('#b9cf5e', CHERRY)); p.dab(oval(.1, .335, .012), '#d9e88a'); },
    young1(p) { twig(p, [[.3, .53], [.42, .4], [.52, .22]], .03, .022, '#7a4a3c'); cherryleaf(p, [[.4, .4], [.05, .08], [-.44, -.3]], .23); crawler(p, [[-.2, -.12], [-.1, -.035], [.0, .045], [.1, .12]], .048, '#6b4a34', { top: true, head: '#6b4a34', headR: .7, bump: .14, shape: (t) => 1 + .35 * Math.exp(-(((t - .8) / .13) ** 2)), skin: (R, T, S, p) => { p.tint(R.band(T(9), T(6), -1.2, 1.2, .02), '#f4eee0', 1); p.tint(R.band(0, .08), '#e9dcc8', .9); dots(p, S, .45, .008, '#c9a884'); dots(p, S, -.45, .008, '#c9a884'); } }); },
    young2(p) { twig(p, [[.34, .54], [.44, .4], [.53, .2]], .034, .024, '#7a4a3c'); cherryleaf(p, [[.42, .4], [.05, .1], [-.5, -.3]], .27, { eaten: [[.93, .5, .045], [.84, .95, .05]] }); p.mist(-.0, .02, .3, .2, '#fbfaea', .5, true);
      crawler(p, [[-.3, -.2], [-.16, -.09], [-.0, .03], [.16, .14], [.24, .2]], .098, '#86b84c', { top: true, head: '#b08a7c', headR: .5, shape: (t) => 1 + .32 * Math.exp(-(((t - .8) / .13) ** 2)), skin: (R, T, S, p) => {
        p.dab(R.band(T(4) - .035, T(4) - .017, -1.2, 1.2, .012), '#efd75a'); p.dab(R.band(T(4) - .052, T(4) - .035, -1.2, 1.2, .012), '#1d1a1e'); for (const v of [.4, -.4]) { dots(p, S, v, .0075, '#5a7fb8', [5, 6, 7, 8, 9, 10, 11]); }
        for (const v of [.5, -.5]) { const [x, y] = R.F(T(3) + .004, v), a = R.A(T(3)); p.dab(oval(x, y, .046, .036, a), '#1d1a1e'); p.dab(oval(x, y, .039, .029, a), '#f0dc66'); p.dab(oval(x, y, .026, .021, a), '#1d1a1e'); p.dab(oval(x + .002, y, .017, .013, a), '#5f86c8'); p.shine(oval(x - .006, y + .007, .004), .9); p.pen([R.F(T(3) + .047, v * .7), R.F(T(3) + .054, v), R.F(T(3) + .043, v * 1.3)], 1, INK, .8); } } }); },
    pupa(p) { bark(p, '#93806e', -.02, .5); p.mist(-.02, 0, .06, .5, '#4a3a34', .3, true); const P = sling(p, -.1, -.05, .78, 1.9, { c: '#8f7452', wing: '#a98d66', spots: '#4a3828' }); p.at(-.1, -.05, .78, 1.9, () => { p.clip(area([[-.47, -.05], [-.4, .05], [-.22, .13], [-.02, .125], [.09, .17], [.19, .12], [.34, .14], [.49, .14], [.42, .03], [.46, -.08], [.3, -.12], [.1, -.17], [-.14, -.15], [-.34, -.11]]), () => { p.pen([[-.46, -.02], [-.1, .01], [.42, .02]], 5, '#3a2a20', .6); for (let k = 0; k < 24; k++) p.dab(oval(p.j(.45), p.j(.15), .014, .009), k % 2 ? '#5a4632' : '#b7c09a', .6); }); }); thread(p, [.03, .08], P(.06, -.2), P(.1, .18)); },
    emerging(p) { bark(p, '#93806e', -.14, .26); husk(p, .1, -.28, .4, 1.45, '#d6c7a8'); fresh(p, 'Tiger Swallowtail', .0, .1, .44); },
  },
  'Mourning Cloak': {
    egg(p) { twig(p, [[-.52, -.2], [-.2, -.05], [.15, .08], [.5, .28]], .1, .075, '#8f7a4a'); willowleaf(p, [[.36, .22], [.36, .36], [.3, .52]], .045); willowleaf(p, [[-.36, -.1], [-.42, .1], [-.36, .3]], .045); const n = 13; for (let k = 0; k < n; k++) for (let r = -2; r <= 2; r++) { const t = (k + (r & 1) * .5) / n, x = -.2 + t * .38, y = -.05 + t * .145 + r * .031 * cos(r * .3), f = cos(r * .52); p.form([[x - .014, y - .014 * f], [x - .017, y + .008 * f], [x, y + .021 * f], [x + .017, y + .008 * f], [x + .014, y - .014 * f], [x, y - .02 * f]], r > 0 ? '#d9b75a' : '#c79a46', { m: .006, w: .8 }); p.shine(oval(x - .005, y + .006, .004), .8); } },   // a collar of small ribbed barrels
    young1(p) { willowtwig(p, .38); const R = leaf(p, [[.36, .4], [.1, .16], [-.36, -.36]], .16, '#93b55a', { peak: .42, veins: 11, teeth: .02, eaten: [[.94, .3, .05], [.87, -.6, .05], [.84, .9, .05]] }); for (let k = 0; k < 26; k++) p.pen([[p.u(-.3, .2), p.u(-.3, .2)], [p.u(-.3, .2), p.u(-.3, .2)]], .35, p.ink ? '#ffffff' : INK, .5);
      for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const v = -.86 + k * .29, [x0, y0] = R.F(.33 + r * .22 - abs(v) * .04, v), [x1, y1] = R.F(.51 + r * .22 - abs(v) * .04, v * (r ? .9 : 1)); crawler(p, [[x0, y0], [(x0 + x1) / 2 + .006, (y0 + y1) / 2], [x1, y1]], .0165, '#4a4038', { top: true, head: '#17141a', headR: 1.05, over: (R, T, S, p) => { for (let n = 2; n <= 12; n += 2) for (const v of [-1, 1]) spine(p, R, S, T, n, v, .02, INK, .7); } }); } },
    young2(p) { willowtwig(p, -.24); willowleaf(p, [[-.3, -.2], [-.44, -.02], [-.46, .24]], .055); willowleaf(p, [[.34, -.18], [.4, .06], [.34, .34]], .055, { eaten: [[.85, .7, .04]] }); willowleaf(p, [[.0, -.22], [.16, -.38], [.38, -.46]], .05);
      crawler(p, [[-.34, -.115], [-.16, -.09], [.02, -.085], [.18, -.06], [.29, .01]], .076, '#2b272b', { head: '#1d1a1e', headR: .74, foot: '#b5552e', skin: (R, T, S, p) => { for (let k = 0; k < 240; k++) p.dab(oval(...R.F(p.r(), p.j(.95)), .0042), '#d9d6cc', .85); }, over: (R, T, S, p) => { for (let n = 1; n <= 13; n++) { for (const v of [.98, .5, -.1]) if (n > 1 || v > .4) spine(p, R, S, T, n, v, v > .9 ? .105 : .07, '#17141a', 2, 3); if (n > 2 && n < 12) { p.tint(oval(...S(n, .74), .02, .017), '#cf4a26', 1); } } } }); },
    pupa(p) { willowtwig(p, .38); willowleaf(p, [[-.34, .4], [-.42, .2], [-.36, -.02]], .05); willowleaf(p, [[.4, .46], [.45, .26], [.38, .06]], .05); hang(p, 'cloak', .0, .37, .78); },
    emerging(p) { willowtwig(p, .42); willowleaf(p, [[.38, .48], [.46, .3], [.42, .1]], .045); outHang(p, 'Mourning Cloak', '#cfc0ae', .45); },
  },
  'Viceroy': {
    egg(p) { willowtwig(p, .4); willowleaf(p, [[-.34, .4], [-.42, .16], [-.34, -.12]], .05); willowleaf(p, [[-.1, .4], [-.06, .2], [-.13, -.04]], .055); lens(p, .19, -.13, .32, [-.13, -.03], EGG.pitted); p.dab(oval(-.13, -.035, .012), '#8a9a5a'); },
    young1(p) { willowtwig(p, .4); willowleaf(p, [[-.34, .4], [-.44, .2], [-.4, -.04]], .05); willowleaf(p, [[.34, .46], [.44, .28], [.42, .06]], .05); const R = leaf(p, [[.18, .43], [.06, .22], [-.02, .02]], .1, WILLOW, { peak: .5, blunt: .5, veins: 8 }); { const o = area([[-.12, .04], [.0, .07], [.1, -.0], [.1, -.12], [-.14, -.12]]); p.clear(o); } p.pen([[-.08, .055], [-.03, .075], [.0, .055], [.05, .07]], 1, '#6a5a2a'); p.pen([[.02, .1], [-.03, -.08], [-.12, -.36]], 2, '#a9b56a');
      crawler(p, [[-.025, .0], [-.045, -.08], [-.075, -.18], [-.105, -.27]], .036, '#6d4a34', { head: '#8a6242', headR: .95, bump: .2, skin: (R, T, S, p) => { p.tint(R.band(T(9), T(7), -1.2, 1.2), '#f0e6d2', 1); }, over: (R, T, S, p) => { spine(p, R, S, T, 2, .7, .035, '#4a3022', 2.2); spine(p, R, S, T, 9, .8, .018, '#4a3022', 2.2); } }); },
    young2(p) { willowtwig(p, -.24); willowleaf(p, [[-.32, -.2], [-.46, -.02], [-.48, .2]], .055); willowleaf(p, [[.36, -.16], [.45, .06], [.42, .32]], .055, { eaten: [[.75, .8, .04], [.9, .2, .04]] }); willowleaf(p, [[.05, -.2], [.2, -.36], [.4, -.42]], .05);
      crawler(p, [[-.32, -.11], [-.14, -.08], [.04, -.08], [.2, -.05], [.3, .04]], .082, '#7a6844', { head: '#8a6242', headR: .72, bump: .18, foot: '#8a7a56', shape: (t) => 1 + .24 * Math.exp(-(((t - .82) / .07) ** 2)) + .12 * Math.exp(-(((t - .12) / .07) ** 2)), skin: (R, T, S, p) => { for (const [n, v, q] of [[9, .8, .03], [8, .55, .042], [7, .5, .045], [6, .75, .034], [7.6, .15, .026]]) p.dab(oval(...S(n, v), q, q * .8, .3), '#f4ead8', .95); for (const n of [13, 12, 11, 10, 9, 8, 7, 6]) p.dab(oval(...S(n, -.7), .03, .02), '#efe4ce', .8); p.tint(R.band(T(2), 1), '#8f7f52', .5); for (let k = 0; k < 70; k++) p.dab(oval(...R.F(p.r(), p.j(.95)), p.u(.004, .011), .004), k % 3 ? '#4a3a24' : '#c9b98a', .7); for (const n of [4, 5, 10, 11]) p.dab(oval(...S(n, .4), .008), '#5f86b8'); },
        over: (R, T, S, p) => { for (const d of [0, 1]) { const [x, y] = R.F(T(2) - d * .03, .85), a = 1.0 + d * .75, P = (q) => [x + cos(a + (d - .6) * q * .5) * q * .15, y + sin(a + (d - .6) * q * .5) * q * .15]; p.pen([P(0), P(.35), P(.7)], 2.6, '#4a3022', .97, { lift: .1 }); p.pen([P(.55), P(.8), P(1)], 4.6, '#4a3022', .97, { lift: .1 }); for (let k = 2; k < 9; k++) for (const s of [-1, 1]) p.hair(...P(k / 8), a + s * 1.2, .02, '#2a1c14', 1); } for (const n of [5, 11, 12]) { const [x, y] = S(n, .95); p.ball(x, y, .018, .02, '#6a5434', { w: .8, m: .006 }); } } }); },
    pupa(p) { willowtwig(p, .38); willowleaf(p, [[-.34, .4], [-.42, .2], [-.36, -.02]], .05); willowleaf(p, [[.4, .46], [.47, .26], [.42, .06]], .05); hang(p, 'viceroy', -.04, .37, .78); },
    emerging(p) { willowtwig(p, .42); willowleaf(p, [[-.36, .42], [-.46, .24], [-.42, .04]], .045); outHang(p, 'Viceroy', '#d6c4a8', .46); },
    bed(p) { twig(p, [[-.52, .24], [-.2, .31], [.15, .34], [.52, .42]], .05, .034, '#96784a'); willowleaf(p, [[-.36, .28], [-.46, .06], [-.42, -.24]], .055, { rib: '#efe0a0' }); leaf(p, [[.36, .39], [.46, .16], [.42, -.12]], .055, '#d9c04f', { veins: 9, slant: .14 }); 
      p.pen([[-.01, .31], [.0, .22], [-.01, .14]], 3.4, '#a9a04a'); const pts = [[-.05, .17], [.04, .17], [.085, .06], [.1, -.08], [.085, -.22], [.05, -.32], [-.03, -.33], [-.075, -.23], [-.095, -.08], [-.085, .06]], o = p.form(pts, '#a8a84c', { m: .045, w: 1.2 }); p.clip(o, () => { p.tint(area([[-.12, .2], [.0, .2], [.02, -.4], [-.12, -.4]]), '#c9b75a', .7); for (let k = 0; k < 8; k++) p.pen([[.02, .1 - k * .05], [.06, .13 - k * .05], [.1, .13 - k * .05]], .6, INK, .5); p.pen([[.0, .18], [.025, -.08], [.01, -.34]], 1.3, INK, .8); for (let k = 0; k < 7; k++) p.pen([[-.02, .1 - k * .06], [.02, .09 - k * .06], [.05, .11 - k * .06]], 1.1, p.ink ? '#fffaf0' : INK, .9); });
      p.ball(.012, -.325, .05, .03, '#4a3a24', { m: 0 }); p.ball(.012, -.325, .032, .026, '#8a6242', { m: .008 }); for (const s of [-1, 1]) p.pen([[.012 + .014 * s, -.34], [.012 + .024 * s, -.375]], 1.8, '#4a3022'); p.pen([[-.03, -.3], [-.1, -.37], [-.11, -.46]], 1.8, '#a9a04a');
      for (let k = 0; k < 6; k++) { const x = -.05 + k * .017; p.pen([[x, .36], [x + .012, .32], [x + .004, .27 - (k % 2) * .04]], 1.5, p.ink ? '#fffaf0' : INK, 1); p.pen([[x + .008, .36], [x + .02, .32], [x + .011, .27]], .5, '#6a5a48', .8); } },
  },
  'Cabbage White': {
    egg(p) { cabbage(p, [[-.5, -.46], [-.28, -.02], [-.12, .5]], .24); lens(p, .19, -.1, .32, [-.2, .22], EGG.white); p.dab(oval(-.2, .225, .008, .014), '#f3cf3f'); p.pen([[-.206, .215], [-.2, .24], [-.194, .215]], .6); },
    young1(p) { cabbage(p, [[-.52, -.3], [-.02, -.04], [.52, .24]], .36, { eaten: [[.42, .5, .035], [.52, -.42, .045], [.66, .42, .035], [.7, -.5, .03], [.3, -.5, .03]] }); crawler(p, [[-.12, .015], [-.03, .055], [.06, .1], [.14, .145]], .029, '#aecb6a', { headR: .92, head: '#b5cd74', skin: (R, T, S, p) => p.dab(R.band(0, 1, .35, .6), '#eee28a', .9), over: (R, T, S, p) => { for (let n = 1; n < 14; n++) for (const v of [1, .5]) spine(p, R, S, T, n, v, .02, '#6a7a4a', .6); } }); },
    young2(p) { cabbage(p, [[-.52, -.36], [-.04, -.18], [.52, .02]], .32, { eaten: [[.36, .62, .06], [.62, .7, .05], [.8, .4, .05], [.3, -.5, .05]] }); crawler(p, [[-.34, -.17], [-.17, -.09], [.02, -.04], [.18, .02], [.31, .09]], .066, '#8fba5a', { head: '#97c063', headR: .72, bump: .06, foot: '#9cc46c', skin: (R, T, S, p) => { p.dab(R.band(0, 1, .74, .86), '#f0e070', .95); for (let n = 1; n < 14; n++) { p.dab(oval(...S(n, -.3), .008, .005), '#f0dc5a'); p.dab(oval(...R.F(T(n) - .016, -.32), .005, .004), '#f0dc5a'); } for (let k = 0; k < 200; k++) p.dab(oval(...R.F(p.r(), p.j(.95)), .0028), k % 2 ? '#5f8a3c' : '#d6e8a0', .7); }, over: (R, T, S, p) => { for (let k = 0; k < 90; k++) { const t = p.r(), v = p.u(-.2, 1), [x, y] = R.F(t, v); p.hair(x, y, R.A(t) + PI / 2 * v + p.j(.3), .02, '#6a8a4a', .5); } } }); },
    pupa(p) { stem(p, [[.15, -.53], [.14, 0], [.17, .53]], .05, .04, '#b59f78'); p.form([[.12, .3], [-.02, .42], [-.2, .43], [-.36, .34], [-.24, .3], [-.06, .29]], CABB, { m: .03 }); p.pen([[.13, .3], [-.06, .36], [-.32, .345]], 1.6, '#eef3dc'); const P = sling(p, -.02, -.1, .7, 1.8, { c: '#b9c98a', wing: '#cdd9a2', spots: '#5a4a34', kind: 'white' }); p.at(-.02, -.1, .7, 1.8, () => { p.pen([[-.4, .02], [-.16, .1], [.1, .14], [.4, .03]], 1.4, '#eadf8a', .8); }); thread(p, [.13, .04], P(.06, -.16), P(.05, .15)); },
    emerging(p) { outSling(p, 'Cabbage White', '#b59f78', '#e6e4c8', .42); },
  },
  'Cecropia Moth': {
    egg(p) { twig(p, [[-.53, .3], [-.3, .4], [-.05, .5]], .034, .024, '#7a4a3c'); cherryleaf(p, [[-.34, .39], [-.4, .1], [-.32, -.22]], .1); cherryleaf(p, [[-.24, .42], [.08, .34], [.42, .16]], .14); lens(p, .15, -.2, .31, [.09, .33], EGG.row('#efe2cc', '#9a4a34', CHERRY, 4)); for (let k = 0; k < 4; k++) p.ball(.06 + k * .021, .34 - k * .008, .011, .01, '#efe2cc', { w: .6, m: .002 }); },
    young1(p) { twig(p, [[.3, .53], [.42, .42], [.53, .26]], .03, .022, '#7a4a3c'); cherryleaf(p, [[.42, .42], [.05, .08], [-.46, -.34]], .27, { eaten: [[.97, .2, .05], [.9, .7, .045], [.9, -.7, .045]] }); for (const [a, b] of [[.2, .55], [.36, .05], [.24, -.5], [.52, .6], [.6, -.45]]) { const x = .36 - a * .84, y = .36 - a * .72, q = [x - b * .15, y + b * .17], d = .86 + p.j(.3); crawler(p, [[q[0] + .085 * cos(d), q[1] + .085 * sin(d)], q, [q[0] - .085 * cos(d + .15), q[1] - .085 * sin(d + .15)]], .03, '#2b272a', { top: true, head: '#17141a', headR: .9, over: (R, T, S, p) => { for (let n = 1; n <= 13; n++) for (const v of [-1, -.35, .35, 1]) { const [x, y] = S(n, v * .8); p.dab(oval(x, y, .0055), '#17141a'); for (const q of [-.4, .1, .5]) p.hair(x, y, R.A(T(n)) + PI / 2 * v + q, .026, INK, .7); } } }); } },
    young2(p) { twig(p, [[-.52, -.28], [-.1, -.22], [.52, -.2]], .04, .03, '#7a4a3c'); cherryleaf(p, [[.36, -.2], [.46, .04], [.4, .34]], .1); cherryleaf(p, [[-.4, -.26], [-.5, -.02], [-.46, .24]], .08); crawler(p, [[-.3, -.115], [-.13, -.09], [.04, -.09], [.19, -.06], [.28, .02]], .08, '#d9cf52', { head: '#c9c04a', headR: .72, bump: .13, foot: '#c9c558', skin: (R, T, S, p) => { for (let n = 1; n < 14; n++) for (const v of [.3, -.2]) p.dab(oval(...R.F(T(n) + .02, v), .0065), '#1d1a1e'); }, over: (R, T, S, p) => { for (let n = 1; n < 14; n++) for (const v of [.95, .45, -.35]) knob(p, R, S, T, n, v, .035, .013, v < .9 ? '#4a68a8' : n < 4 ? '#e0762a' : '#eaa92e'); } }); },
    young3(p) { twig(p, [[-.52, -.31], [-.1, -.27], [.52, -.25]], .05, .036, '#7a4a3c'); cherryleaf(p, [[.4, -.25], [.5, -.02], [.46, .3]], .08, { eaten: [[.85, .5, .05], [.97, 0, .04]] }); cherryleaf(p, [[-.44, -.3], [-.38, -.42], [-.18, -.5]], .06); cherryleaf(p, [[.1, -.27], [.24, -.42], [.44, -.47]], .06); crawler(p, [[-.4, -.115], [-.22, -.09], [0, -.085], [.21, -.06], [.33, .04]], .118, '#8fc58a', { head: '#9ccb74', headR: .6, bump: .11, foot: '#a3cf80', skin: (R, T, S, p) => { p.tint(R.band(0, 1, .3, 1.2), '#a9d3b4', .7); p.dab(R.band(0, 1, -.62, -.56), '#5f93a8', .5); for (let n = 4; n < 13; n++) p.dab(oval(...R.F(T(n) + .012, -.42), .005, .009), '#3f5f6a'); }, over: (R, T, S, p) => { for (let n = 1; n < 14; n++) { knob(p, R, S, T, n, -.38, .03, .012, '#6f9fd0'); knob(p, R, S, T, n, .12, .032, .013, n < 2 ? '#6f9fd0' : '#7fb0dc'); knob(p, R, S, T, n, .93, n === 2 || n === 3 ? .066 : .05, n === 2 || n === 3 ? .025 : n === 11 ? .021 : .0165, n === 1 || n > 12 ? '#7fb0dc' : n < 4 ? '#e0502f' : '#f2c93c'); if (n === 2 || n === 3) knob(p, R, S, T, n, .5, .055, .021, '#e0502f'); } } }); },
    cocoon(p) { twig(p, [[-.52, -.14], [-.2, -.03], [.15, .06], [.52, .24]], .046, .032, '#7a4a3c'); cherryleaf(p, [[.34, .14], [.44, -.04], [.38, -.28]], .09); cherryleaf(p, [[-.36, -.07], [-.46, .12], [-.4, .36]], .09);
      p.at(-.02, -.09, .8, .34, () => { leaf(p, [[-.4, .1], [-.1, .34], [.34, .38]], .16, CHERRY, { veins: 8, teeth: .035 }); const pts = [[-.52, .06], [-.38, .14], [-.12, .235], [.14, .22], [.36, .13], [.54, .06], [.38, -.06], [.12, -.2], [-.14, -.225], [-.36, -.11]], o = p.form(pts, '#c2a077', { m: .06, w: 1.3 }); p.clip(o, () => { for (let k = 0; k < 40; k++) { const q = p.j(.23); p.pen([[-.55, .05 + q * .12], [-.15 + p.j(.1), q * 1.04], [.16 + p.j(.1), q], [.55, .05 + q * .1]], .55, p.ink ? (k % 3 ? '#7a5838' : '#f6e8c8') : INK, k % 3 ? .55 : .8); } for (let k = 0; k < 12; k++) { const x = -.4 + k * .07; p.pen([[x, .24], [x + p.j(.08), .0], [x + p.j(.08), -.24]], .4, p.ink ? '#fbf0d8' : INK, .6); } }); leaf(p, [[.42, -.12], [.1, -.16], [-.34, -.12]], .12, CHERRY, { veins: 8, teeth: .035 }); for (let k = 0; k < 16; k++) { const x = -.3 + k * .042; p.pen([[x, .06 + p.j(.03)], [x + .02, -.05], [x + p.j(.05), -.16]], .5, p.ink ? '#fffaf0' : INK, .7); } for (const x of [-.47, -.43, -.39, .39, .43, .47]) p.pen([[x, .13], [x + .02, .06], [x + .005, -.02]], 1.2, '#efdcb8', .95); }); },
    emerging(p) { twig(p, [[-.52, .3], [-.2, .36], [.15, .38], [.52, .47]], .044, .032, '#7a5540'); p.at(.26, .33, .42, .2, () => { const pts = [[-.5, .04], [-.12, .22], [.2, .2], [.52, .04], [.2, -.18], [-.14, -.2]], o = p.form(pts, '#a9825a', { m: .04, w: 1.2 }); p.clip(o, () => { for (let k = 0; k < 16; k++) { const q = p.j(.2); p.pen([[-.55, .03], [0, q], [.55, .03]], .6, p.ink ? (k % 2 ? '#5a3820' : '#e8cfa0') : INK, .6); } }); p.ball(-.45, .0, .07, .09, '#3a261a', { m: 0 }); }); fresh(p, 'Cecropia Moth', -.06, -.0, .48); },
  },
  'Luna Moth': {
    egg(p) { twig(p, [[-.53, .34], [-.3, .42], [-.05, .5]], .03, .02, '#e0d6c4'); birchleaf(p, [[-.36, .4], [-.42, .18], [-.38, -.1]], .1); birchleaf(p, [[-.2, .45], [.08, .34], [.42, .18]], .16); lens(p, .15, -.2, .31, [.1, .32], EGG.row('#d9c7a4', '#5a3f2c', BIRCH, 3)); for (let k = 0; k < 3; k++) p.ball(.08 + k * .021, .33 - k * .008, .011, .01, '#cdb890', { w: .6, m: .002 }); },
    young1(p) { twig(p, [[.28, .53], [.42, .42], [.53, .28]], .026, .02, '#e0d6c4'); birchleaf(p, [[.42, .41], [.06, .08], [-.46, -.36]], .3, { eaten: [[.93, .4, .05], [.86, .85, .05]] }); crawler(p, [[-.17, -.1], [-.07, -.02], [.03, .055], [.12, .11]], .04, '#a9cf5e', { head: '#8a6a3c', headR: .85, bump: .13, foot: '#8fb84a', skin: (R, T, S, p) => p.dab(R.band(0, 1, -.35, -.18), '#eee28a', .8), over: (R, T, S, p) => { for (let n = 1; n < 14; n++) for (const v of [1, .45]) { p.dab(oval(...S(n, v * .85), .006), '#8a5a2c'); spine(p, R, S, T, n, v, .035, '#5a4a2c', .7); spine(p, R, S, T, n, v * .9, .024, '#5a4a2c', .6); } } }); },
    young2(p) { twig(p, [[-.52, -.3], [-.1, -.26], [.52, -.24]], .04, .03, '#e6dccb'); for (const x of [-.34, -.02, .2]) p.pen([[x, -.27], [x + .03, -.265], [x + .06, -.268]], 1.5, INK, .7); birchleaf(p, [[.38, -.24], [.48, -.02], [.44, .26]], .1, { eaten: [[.9, .4, .05]] }); birchleaf(p, [[-.42, -.29], [-.34, -.42], [-.14, -.5]], .08); birchleaf(p, [[.06, -.26], [.2, -.4], [.42, -.46]], .08);
      crawler(p, [[-.36, -.11], [-.2, -.085], [0, -.08], [.19, -.055], [.3, .04]], .112, '#a6d25c', { head: '#8fae4e', headR: .58, bump: .22, foot: '#9a7a4c', skin: (R, T, S, p) => { p.dab(R.band(0, T(3), -.44, -.33), '#fbf3a2', .95); for (let n = 4; n < 13; n++) p.dab(R.band(T(n) - .044, T(n) - .031, -.35, .95, -.006), '#fbf3a2', 1); p.dab(R.band(0, .03, -1, 1), '#8a5a3c', .7); }, over: (R, T, S, p) => { for (let n = 1; n < 14; n++) for (const v of [.9, .2, -.5]) { const [x, y] = S(n, v); p.dab(oval(x, y, .0115), '#c9462f'); p.shine(oval(x - .003, y + .004, .0035), .8); spine(p, R, S, T, n, v, .032, '#5a4a34', .7); } } }); },
    cocoon(p) { p.mist(0, -.1, .55, .4, '#8a6f4c', .4); for (const [x, y, a, l, c] of [[-.48, -.28, .3, .5, '#b08a56'], [.5, -.3, 2.8, .5, '#a5743f'], [-.4, .22, -.4, .46, '#b9955c'], [.46, .24, 3.5, .5, '#9c7a48'], [-.2, -.42, .1, .5, '#a5743f']]) litterleaf(p, x, y, a, l, c); p.mist(0, -.08, .42, .3, '#3a2a1c', .5, true);
      p.at(0, -.04, .84, .2, () => { const pts = [[-.44, 0], [-.34, .19], [-.04, .27], [.28, .22], [.45, .03], [.36, -.17], [.06, -.26], [-.28, -.2]], o = p.form(pts, '#d6bd8f', { m: .06, w: 1.3 }); p.clip(o, () => { for (let k = 0; k < 34; k++) p.pen([[-.5, p.j(.2)], [p.j(.2), p.j(.28)], [.5, p.j(.2)]], .45, p.ink ? (k % 2 ? '#7a5c36' : '#fff4d8') : INK, .55); }); leaf(p, [[-.56, .1], [-.1, .2], [.44, .12]], .2, '#93ad55', { veins: 7, teeth: .05, peak: .35, slant: .22 }); leaf(p, [[.5, -.2], [.1, -.2], [-.34, -.14]], .13, '#a9b45c', { veins: 7, teeth: .05, peak: .35, slant: .22 }); for (let k = 0; k < 18; k++) { const x = -.3 + k * .04; p.pen([[x, .07 + p.j(.04)], [x + .02, -.02], [x + p.j(.05), -.12]], .5, p.ink ? '#fffaf0' : INK, .8); } });
      litterleaf(p, -.46, -.34, .35, .34, '#c29a63'); grass(p, .2, .46, -.44, 12, .3); grass(p, -.5, -.36, -.4, 8, .3); },
    emerging(p) { twig(p, [[-.52, .33], [-.2, .39], [.15, .41], [.52, .49]], .034, .026, '#e0d6c4'); for (const x of [-.4, -.24, .3]) p.pen([[x, .37], [x + .03, .38], [x + .05, .375]], 1.4, INK, .7); birchleaf(p, [[.36, .46], [.47, .28], [.44, .04]], .1); birchleaf(p, [[-.4, .36], [-.5, .18], [-.46, -.02]], .08); fresh(p, 'Luna Moth', .0, .08, .5, 0, .95); },
  },
  'Isabella Tiger Moth': {
    egg(p) { plantain(p, -.5, .02, .55, .86, .15); plantain(p, -.46, -.1, -.35, .46, .1); lens(p, .15, -.17, .32, [-.1, .27], EGG.patch('#f0e8c8', '#8aae5a')); for (let k = 0; k < 9; k++) p.ball(-.12 + (k % 3) * .02, .255 + Math.floor(k / 3) * .017, .009, .009, '#f0e8c8', { w: .5, m: .001 }); },
    young1(p) { plantain(p, -.52, -.34, .6, 1.2, .24, { eaten: [[.7, .55, .05], [.8, .7, .045], [.55, -.6, .04]] }); crawler(p, [[-.17, -.1], [-.07, -.04], [.03, .03], [.12, .08]], .036, '#b58a4e', { head: '#3a2a20', headR: .9, skin: (R, T, S, p) => dots(p, S, .4, .009, '#6a4a2c'), over: (R, T, S, p) => { for (let n = 1; n < 14; n++) for (const v of [1, .5, 0]) for (const q of [-.5, -.1, .4]) { const [x, y] = S(n, v * .8); p.hair(x, y, R.A(T(n)) + PI / 2 * (v || .2) + q, .06, q < 0 ? '#3a2c24' : '#9a6a34', .8, p.j(.3)); } } }); },
    young2(p) { p.mist(0, -.22, .5, .12, '#a08a5c', .4); grass(p, -.46, .46, -.24, 22, .22); plantain(p, .3, -.24, .9, .4, .08, { eaten: [[.9, .4, .05]] }); plantain(p, -.34, -.24, 2.3, .3, .06); WOOLLY(p, [[-.33, -.115], [-.16, -.085], [.02, -.08], [.18, -.095], [.32, -.125]], .1); grass(p, -.44, .44, -.29, 14, .1); },
    cocoon(p) { p.mist(0, -.14, .55, .36, '#8a6f4c', .4); for (const [x, y, a, l, c] of [[-.48, -.3, .3, .5, '#b08a56'], [.5, -.3, 2.8, .5, '#a5743f'], [-.44, .16, -.3, .42, '#b9955c'], [.46, .16, 3.4, .44, '#9c7a48']]) litterleaf(p, x, y, a, l, c); p.mist(0, -.1, .42, .28, '#3a2a1c', .5, true);
      p.at(0, -.05, .82, .12, () => { const pts = [[-.43, 0], [-.3, .17], [0, .235], [.3, .18], [.44, .01], [.3, -.17], [0, -.22], [-.3, -.17]], o = p.form(pts, '#8a5f3e', { m: .06, w: .8 }), win = area([[-.2, .02], [-.08, .1], [.12, .1], [.24, .03], [.2, -.07], [.05, -.11], [-.14, -.08]]); p.clip(win, () => { p.tint(win, '#4a2c1c'); p.form([[-.26, -.01], [-.1, .06], [.14, .07], [.26, .02], [.14, -.06], [-.1, -.06]], '#7a3f24', { m: .02 }); for (let k = 0; k < 5; k++) p.pen([[-.18 + k * .045, .08], [-.165 + k * .045, 0], [-.18 + k * .045, -.08]], .7); });
        for (let k = 0; k < 420; k++) { const a = p.r() * 6.283, m = p.u(.52, 1), x = cos(a) * .42 * m, y = sin(a) * .22 * m; p.hair(x, y, a + PI / 2 + p.j(1.1), p.u(.06, .13), ['#2a201e', '#b8602a', '#d98a4a', '#4a342a'][k % 4], .8, p.j(.8), .85); } });   // woven from its own black and rust hairs, with a thin place that shows the pupa
      litterleaf(p, -.48, -.36, .3, .32, '#c29a63'); litterleaf(p, .48, -.36, 2.85, .32, '#b5803f'); grass(p, -.5, -.34, -.38, 8, .3); grass(p, .3, .48, -.4, 9, .32); },
  },
  'Common Eastern Bumble Bee': {
    egg(p) { mousenest(p); const w = p.ball(-.04, -.12, .19, .1, '#b98a42', { m: .04 }); p.clip(w, () => { for (let k = 0; k < 30; k++) p.dab(oval(-.04 + p.j(.18), -.12 + p.j(.1), .014, .009), k % 2 ? '#8f6428' : '#e0b45c', .6); }); for (const [x, y, a] of [[-.13, -.16, .3], [-.09, -.175, -.2], [-.05, -.165, .5], [-.01, -.18, .1], [.03, -.165, -.4]]) p.ball(x, y, .034, .0125, '#fbf6e4', { rot: a, m: .006, w: .8 }); pot(p, .23, -.12, 1.15); beast(p, cast(BUMBLE), -.03, .02, .33, 1.45); },
    young1(p) { mousenest(p); const w = p.ball(-.05, -.09, .24, .17, '#b98a42', { m: .04 }); p.clip(w, () => { for (let k = 0; k < 30; k++) p.dab(oval(-.05 + p.j(.24), -.09 + p.j(.17), .014, .009), k % 2 ? '#8f6428' : '#e0b45c', .6); }); const h = p.ball(-.05, -.09, .195, .13, '#7a5226', { m: 0 }); p.clip(h, () => { p.mist(-.05, .0, .2, .1, '#2a1a10', .5, true); for (const [x, y, a] of [[-.17, -.05, .5], [-.05, -.03, 2.2], [.075, -.06, 4], [-.12, -.15, 3.3], [.01, -.155, 1.1]]) maggot(p, x, y, .083, a); }); pot(p, .25, -.17, 1.05); beast(p, cast(BUMBLE), .12, .15, .29, .9); },
    pupa(p) { mousenest(p); for (const [x, y] of [[-.2, .0], [-.09, .035], [.03, .03], [.14, -.01], [-.24, -.11], [-.13, -.08], [-.01, -.085], [.1, -.12], [-.17, -.2], [-.05, -.21], [.05, -.23]]) cocoon(p, x, y, 1.12); pot(p, .25, -.17, 1.05); beast(p, cast(BUMBLE), -.03, .08, .31, 1.45); },
    nest(p) { mousenest(p); for (const [x, y, o] of [[-.2, .04, 0], [-.09, .08, 1], [.03, .07, 0], [.14, .03, 2], [-.24, -.08, 1], [-.13, -.05, 2], [-.01, -.055, 1], [.1, -.09, 0], [.2, -.1, 2], [-.18, -.18, 1], [-.06, -.18, 0], [.05, -.2, 2]]) cocoon(p, x, y, 1.12, o); beast(p, cast(BUMBLE), -.04, .06, .29, 1.2); for (const [x, y, r] of [[-.2, -.12, -.6], [.17, -.12, 2.5], [.2, .13, 3.9]]) beast(p, cast(BUMBLE), x, y, .16, r); },
    colony(p) { mousenest(p); let k = 0; for (let r = 0; r < 6; r++) for (let q = 0; q < 7; q++) { const x = -.29 + q * .097 + (r % 2) * .045, y = .2 - r * .087; if (hypot(x / .33, (y + .02) / .31) < 1) cocoon(p, x, y, .98, (k++ * 7 + r) % 5 < 3 ? (k % 3 ? 2 : 1) : 0); } beast(p, cast(BUMBLE), .02, .0, .27, .7); for (const [x, y, r] of [[-.22, .12, 1], [-.05, .2, 2.5], [.17, .17, 4], [-.24, -.09, -.3], [-.09, -.2, .5], [.13, -.19, 2], [.27, -.04, 1.2], [-.12, .02, 5], [.36, .27, -.8]]) beast(p, cast(BUMBLE), x, y, p.u(.13, .165), r); },
  },
  'Common Whitetail': {
    egg(p) { pond(p, .3); for (const r of [.03, .06, .1]) p.pen([[-.24 - r, .305], [-.24, .305 + r * .22], [-.24 + r, .305], [-.24, .305 - r * .22]], .8, '#3f6a72', .8, { closed: true }); for (const [x, y] of [[-.24, .24], [-.22, .17], [-.26, .12], [-.21, .06], [-.25, 0], [-.28, -.07], [-.22, -.12], [-.26, -.18], [-.2, -.22]]) p.ball(x, y, .01, .008, '#f0dca0', { w: .6, m: .002 }); lens(p, .17, -.03, .3, [-.23, -.15], EGG.pond, '#cfe2d0'); },
    young1(p) { pond(p, .36, -.2); p.mist(0, -.15, .2, .08, '#3a2c20', .35, true); p.at(.02, -.02, .34, -.7, () => nymph(p, '#b8a676', true)); for (const [x, y] of [[-.3, .1], [.24, .16], [-.2, .2], [.33, .0]]) { p.ball(x, y, .011, .016, '#e6d2a8', { w: .6, m: .003 }); p.hair(x, y + .012, .6, .03, INK, .5); p.hair(x, y + .012, 2.5, .03, INK, .5); } },   // water fleas: the first prey
    young2(p) { pond(p, .42, -.04); p.mist(0, -.22, .36, .2, '#33261c', .5, true); p.at(0, -.12, .64, -.5, () => nymph(p)); const m = [[-.5, -.36], [-.3, -.3], [-.12, -.35], [.06, -.33], [.3, -.38], [.42, -.42], [.2, -.6], [-.4, -.6]]; for (let k = 0; k < 40; k++) p.dab(oval(-.05 + p.j(.34), -.2 + p.j(.2), p.u(.008, .02), .006, p.j(.5)), k % 2 ? '#84705a' : '#6a5744', .75); p.clip(area([[-.5, -.2], [.45, -.2], [.4, -.42], [.2, -.48], [-.2, -.48], [-.45, -.4]]), () => p.tint(area(m), '#84705a', .7)); },   // silt settles over it
    emerging(p) { for (const [x, t, h] of [[-.34, -.05, .74], [.38, .06, .8], [.3, -.03, .6]]) leaf(p, [[x, -.5], [x + t * .5, -.5 + h * .5], [x + t, -.5 + h]], .016, '#9cba6a', { veins: 0 }); { const o = area([[-.5, -.36], [0, -.35], [.5, -.36], [.4, -.48], [0, -.52], [-.4, -.48]]); p.tint(o, '#9cc0b4', .7); for (let k = 0; k < 7; k++) p.pen([[-.42 + k * .12, -.39 - (k % 3) * .03], [-.37 + k * .12, -.385 - (k % 3) * .03], [-.32 + k * .12, -.39 - (k % 3) * .03]], .7, '#4d7a80', .8); } stem(p, [[.03, -.45], [.0, 0], [.02, .53]], .034, .022, '#a3b86a');
      p.at(.0, -.2, .36, .05, () => { nymph(p, '#cdb88c'); p.form([[0, .4], [.035, .28], [.03, .1], [0, .02], [-.03, .1], [-.035, .28]], '#4a3828', { m: 0, w: .9 }); for (const s of [-1, 1]) p.pen([[.02 * s, .3], [.05 * s, .2], [.02 * s, .08]], .6, p.ink ? '#fffaf0' : INK, .8); });   // the split skin, white threads and all
      const sp = { ...cast('Common Whitetail'), f: '#c9b27e', thx: '#a58f66' }; p.at(.0, .17, .4, -.04, () => { for (const s of [-1, 1]) for (const [a, l, w] of [[-1.02, .84, .1], [-1.3, .78, .12]]) { const q = (t, v) => { const b = s > 0 ? a : PI - a; return [.05 * s + cos(b) * t * l - sin(b) * v * s, .36 + sin(b) * t * l + cos(b) * v * s]; }, pts = [q(0, .02), q(.3, w * .7), q(.7, w * .8), q(.96, w * .5), q(1, 0), q(.9, -w * .6), q(.5, -w * .7), q(.15, -w * .4)], o = area(pts); p.clear(o); p.tint(o, '#e3ead9', .7); p.pen(pts, 1, INK, .85, { closed: true }); p.clip(o, () => { for (const v of [-.4, 0, .4]) p.pen([q(0, 0), q(.5, w * v), q(1, w * v * 1.2)], .5, INK, .6); for (let k = 1; k < 9; k++) p.pen([q(k / 9, -w), q(k / 9, w)], .35, INK, .4); }); } beast(p, sp, 0, 0, 1, 0); }); },
  },
  'Asian Lady Beetle': {
    egg(p) { aphidleaf(p, [[-.5, .02], [-.1, .28], [.46, .36]], .17); for (const [x, y, a] of [[-.28, .16, .4], [-.22, .22, 1.3], [-.17, .15, 2.4], [-.3, .24, -.4]]) aphid(p, x, y, .035, a); lens(p, .15, -.18, .32, [.12, .3], EGG.stood); for (let k = 0; k < 11; k++) p.ball(.09 + (k % 4) * .017, .285 + Math.floor(k / 4) * .017, .0065, .009, '#f3cb52', { w: .5, m: .001 }); },
    young1(p) { aphidleaf(p, [[-.52, -.3], [-.02, .02], [.52, .26]], .32); for (const [x, y, a] of [[.2, .12, .4], [.27, .2, 1.4], [.17, .22, 2.6], [.33, .11, -.6], [-.3, -.04, .9], [-.26, -.2, 2], [.06, .26, .4]]) aphid(p, x, y, .062, a); p.at(-.03, .0, .27, -.95, () => alligator(p)); },
    young2(p) { aphidleaf(p, [[-.52, -.34], [-.02, -.04], [.52, .22]], .36); for (const [x, y, a] of [[.33, .12, .4], [.36, .25, 1.4], [.22, .28, 2.6], [-.36, -.05, .9], [-.22, .12, 2], [.1, -.27, 2.2]]) aphid(p, x, y, .062, a); p.at(-.03, -.01, .6, -.95, () => alligator(p, true)); },
    pupa(p) { aphidleaf(p, [[-.52, -.34], [-.02, -.04], [.52, .22]], .36); p.mist(.02, -.06, .26, .2, '#3f5a2a', .4, true); p.at(0, 0, .52, .5, () => { for (let k = 0; k < 14; k++) p.hair(p.j(.14), -.36 + p.j(.04), -PI / 2 + p.j(1.4), .12, '#2a262a', 1.1); p.ball(0, -.38, .15, .07, '#3a353a', { m: .01 }); PUPADOME(p, '#ec8a34', true); }); },
    emerging(p) { aphidleaf(p, [[-.52, -.34], [-.02, -.04], [.52, .22]], .36); p.at(-.2, -.12, .34, .9, () => { p.ball(0, -.38, .15, .07, '#3a353a', { m: .01 }); PUPADOME(p, '#e6cda0', false); p.form([[0, .42], [.07, .25], [.05, .0], [0, -.08], [-.05, .0], [-.07, .25]], '#5a4632', { m: 0, w: .9 }); }); beast(p, { ...cast('Asian Lady Beetle'), f: '#f3c96a', marks: [] }, .13, .08, .42, -.9); },
  },
  'Big Dipper Firefly': {
    egg(p) { soil(p, .26); for (const [x, y] of [[-.26, .1], [-.235, .095], [-.25, .078], [-.225, .118], [-.275, .083]]) p.ball(x, y, .012, .012, '#f3ecca', { w: .6, m: .002 }); lens(p, .15, -.12, .3, [-.25, .095], EGG.soil, '#6f5440'); },
    young1(p) { soil(p, .26); room(p, 0, -.06, .24, .11, .05); glower(p, 0, -.06, .3, '#8a6a58'); },
    young2(p) { soil(p, .26); room(p, 0, -.08, .38, .17, .04); { const E = ribbon([[.46, .1], [.38, .06], [.31, -.03], [.34, -.13], [.42, -.2], [.4, -.3], [.3, -.34]], (t) => .021 * sin(PI * min(1, t * .85 + .12)) ** .4), e = poly(E.all()); p.clear(e); p.tint(e, '#cf9684'); p.clip(e, () => { p.dab(E.band(.24, .36), '#b9705e', .7); for (let k = 1; k < 30; k++) p.pen([E.F(k / 30, -1), E.F(k / 30, 1)], .45, '#7a3f34', .6); }); p.round(e, '#cf9684', .014); p.pen(every(E.all(), 3), .9, INK, .85, { closed: true }); } glower(p, -.05, -.09, .56); },   // on the heels of an earthworm
    pupa(p) { soil(p, .26); room(p, 0, -.1, .33, .2, .04); if (p.ink) { p.mist(-.02, -.1, .3, .19, '#dcec7a', .4, true); } p.at(.0, -.1, .56, -.12, () => { const c = '#f0dfb8'; for (const x of [.02, .1, .18]) p.pen([[x, -.08], [x + .06, -.21], [x - .06, -.24]], 2.6, '#d9bd90'); const ab = p.form([[.02, .16], [-.16, .2], [-.34, .13], [-.46, -.02], [-.48, -.16], [-.38, -.14], [-.24, -.09], [-.06, -.12], [.06, -.1]], c, { m: .05, w: 1.15 }); p.clip(ab, () => { for (let k = 0; k < 6; k++) p.pen([[-.42 + k * .07, .22], [-.36 + k * .065, .04], [-.37 + k * .06, -.2]], .8, INK, .55); if (p.ink) p.mist(-.42, -.1, .14, .12, '#d8f060', .9, true); }); p.form([[.06, .1], [-.02, .02], [-.12, -.14], [-.04, -.18], [.08, -.08], [.14, .04]], mix(c, '#c9a878', .35), { m: .02, w: 1 }); p.form([[.02, .17], [.16, .23], [.32, .2], [.42, .07], [.38, -.06], [.24, -.07], [.08, -.06]], mix(c, '#e8a8a0', .35), { m: .04, w: 1.15 }); p.ball(.33, -.06, .07, .06, c, { m: .02 }); p.ball(.35, -.05, .032, .036, '#3a2a26', { m: .005, w: .8 }); p.pen([[.3, -.08], [.18, -.12], [.02, -.1]], 1.3, '#c9a878'); }); },   // pale and soft, legs folded, tail still alight
  },
  'Chinese Mantis': {
    egg(p) { mantisstem(p); FOAM(p, .02, .02, .66, 1.46, '#c39a62'); },
    emerging(p) { mantisstem(p); FOAM(p, .02, .16, .6, 1.46, '#c39a62'); let k = 0; for (const [x, y, l] of [[-.18, -.06, .1], [-.09, -.2, .24], [.0, -.12, .16], [.08, -.29, .3], [.17, -.14, .2], [-.24, -.3, .26], [.24, -.36, .4], [-.06, -.4, .42], [-.33, -.12, .1], [.32, -.04, .1]]) { p.pen([[x * .35 + .02, y + l], [x * .8, y + l * .45], [x, y + .05]], .5, p.ink ? '#a89468' : INK, .7); p.at(x, y, .2, [-1.5, -.9, -2, -1.2, -.5, -1.9, -1, -1.6, -2.3, -.3][k], () => mantling(p, '#dcc488'), k % 2 === 1); k++; } for (const [x, y] of [[.02, .16], [-.05, .24], [.08, .07], [.0, .05]]) { p.ball(x + .05, y, .03, .017, '#ecd9a0', { rot: -.6, w: .8, m: .006 }); p.ball(x + .078, y - .02, .013, .013, '#ecd9a0', { w: .8, m: .003 }); p.dab(oval(x + .082, y - .018, .005), '#3a2a1c'); } },
    young1(p) { grassy(p); p.at(-.02, .03, .44, .3, () => mantling(p, '#cdb478')); aphid(p, .3, .23, .04, .8); },
    young2(p) { grassy(p); p.at(-.04, .02, .8, .24, () => mantling(p, '#a9b060', true)); },
    laying(p) { mantisstem(p, -.1); FOAM(p, -.1, .22, .44, 1.46, '#efe2c0', true); p.at(.12, -.05, .56, -1.95, () => { const sp = cast('Chinese Mantis'); p.rub = true; KIT.mantis(p, sp); p.rub = false; KIT.mantis(p, sp); }); },
  },
  'Common True Katydid': {
    egg(p) { bark(p, '#93806e', -.42, .42); const h = p.form([[-.03, .38], [.06, .24], [.11, .05], [.08, -.18], [.02, -.38], [-.07, -.24], [-.12, -.04], [-.1, .18]], '#4a3a31', { m: 0, w: 1.2 }); p.clip(h, () => p.mist(-.04, .12, .12, .3, '#1a1210', .6, true)); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const y = .23 - k * .07 - (s > 0 ? .035 : 0); p.at(.0 + s * .036, y, .15 * (1 - (k - 3) ** 2 * .02), 1.57 - s * .5, () => { p.form([[-.55, 0], [-.25, .19], [.2, .2], [.55, .02], [.22, -.17], [-.24, -.18]], k % 2 ? '#8d8f8c' : '#a3a49c', { m: .014, w: 1.05 }); p.pen([[-.4, .02], [0, .07], [.42, .02]], .6, p.ink ? '#e6e6dc' : INK, .8); }); } },   // slate gray, flat, pointed at both ends
    young1(p) { oakleaf(p, [[-.5, -.36], [-.02, -.06], [.5, .2]], .27); p.at(.0, .05, .34, .5, () => katyling(p, '#a9cf62')); },
    young2(p) { oakleaf(p, [[-.52, -.42], [-.02, -.24], [.52, -.08]], .22); p.at(.06, .04, .74, .3, () => katyling(p, '#86b84c', true)); },
  },
  'Scissor Grinder Cicada': {
    young2(p) { soil(p, .32); const r = [[-.5, .08], [-.3, .04], [0, .1], [.28, .03], [.5, .05]]; stem(p, r, .1, .06, '#a97f56'); for (const q of [[[-.36, .03], [-.41, -.12], [-.37, -.28]], [[.36, .02], [.43, -.12], [.4, -.28]]]) stem(p, q, .034, .01, '#a97f56'); room(p, 0, -.16, .34, .23); stem(p, [[-.34, .04], [-.15, .08], [0, .1], [.16, .07], [.34, .03]], .09, .072, '#a97f56'); for (let k = 0; k < 5; k++) p.pen([[-.34, .02 + k * .014], [0, .075 + k * .014], [.34, .005 + k * .014]], .5, INK, .4); p.at(-.02, -.12, .53, .46, () => burrower(p)); },
    young1(p) { soil(p, .22); p.pen([[-.5, .02], [-.2, -.04], [.1, .0], [.5, -.05]], 4.5, '#c9a578', .95, { lift: .3 }); p.pen([[.1, .0], [.22, -.14], [.3, -.3]], 2.6, '#c9a578', .95); p.pen([[-.2, -.04], [-.28, -.2], [-.24, -.36]], 2.4, '#c9a578', .95); room(p, -.0, -.13, .19, .115, .1); p.pen([[-.2, -.04], [.0, -.02], [.18, -.01]], 4.5, '#c9a578', .95, { lift: 0 }); p.pen([[-.2, -.055], [.0, -.036], [.18, -.025]], .7, INK, .6); p.at(-.01, -.12, .28, .5, () => burrower(p, '#f2e4c6', false)); },
    egg(p) { twig(p, [[-.52, .2], [-.2, .28], [.15, .32], [.52, .44]], .09, .07, '#8a6c54'); for (let k = 0; k < 6; k++) { const x = -.28 + k * .1, y = .265 + k * .02; p.form([[x - .022, y - .02], [x - .006, y + .02], [x + .024, y + .03], [x + .03, y + .008], [x + .008, y - .018]], '#e2c594', { w: .9, m: 0 }); for (let q = 0; q < 6; q++) p.hair(x + .004 + p.j(.018), y + p.j(.012), .9 + p.j(.8), .032, '#8a6438', .9); }
      lens(p, .1, -.17, .33, [.02, .33], (p) => { p.tint(area([[-1.2, 1.2], [1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]), '#dcb988', .8); for (let k = 0; k < 15; k++) p.pen([[-1.1, .95 - k * .14], [0, 1 - k * .14 + p.j(.03)], [1.1, 1.05 - k * .14]], .7, '#8a6438', .6); p.tint(area([[-1.2, .72], [0, .78], [1.2, .86], [1.2, 1.3], [-1.2, 1.3]]), '#7a5c46', .9); p.form([[-.3, .82], [.1, .86], [.42, .45], [.66, -.1], [.62, -.55], [.2, -.62], [-.2, -.4], [-.4, .15]], '#8a5f3a', { m: .02 }); for (let k = 0; k < 6; k++) for (const s of [0, 1]) p.ball(-.12 + k * .1 + s * .22, .36 - k * .15 + s * .06, .27, .082, '#fdf6e0', { rot: -1.0, m: .014, w: 1 }); }); },
    emerging(p) { bark(p, '#8d7a69', -.36, .36); p.mist(.03, -.2, .2, .26, '#33261e', .45, true);
      p.at(.0, -.2, .5, .06, () => { const c = '#c08a4c', d = '#8a5a2c'; for (const s of [-1, 1]) { p.pen([[.1 * s, .3], [.3 * s, .36], [.26 * s, .56]], 4, d); p.pen([[.13 * s, .12], [.34 * s, .14], [.38 * s, .3]], 2.6, d); p.pen([[.13 * s, .02], [.36 * s, -.06], [.38 * s, -.24]], 2.6, d); }
        const o = p.form([[0, .46], [.14, .42], [.2, .22], [.17, .04], [.2, -.14], [.12, -.38], [0, -.48], [-.12, -.38], [-.2, -.14], [-.17, .04], [-.2, .22], [-.14, .42]], c, { m: .04, w: 1.2 }); p.clip(o, () => { for (let k = 0; k < 7; k++) p.pen([[-.22, -.04 - k * .06], [0, -.07 - k * .06], [.22, -.04 - k * .06]], .9, INK, .6); }); for (const s of [-1, 1]) { p.form([[.07 * s, .16], [.17 * s, .12], [.16 * s, -.1], [.08 * s, -.12]], '#a87238', { m: .015, w: .9 }); p.ball(.12 * s, .42, .04, .035, '#e8d2a0', { w: .9, m: .006 }); } p.form([[0, .44], [.075, .3], [.06, .08], [0, .0], [-.06, .08], [-.075, .3]], '#3a261a', { m: 0, w: 1 }); });
      p.at(.0, .12, .46, .03, () => { const sp = { ...cast('Scissor Grinder Cicada'), f: '#b5d6b8', dark: '#dcd9ae' }; p.rub = true; KIT.cicada(p, sp); p.rub = false; KIT.cicada(p, sp); for (const s of [-1, 1]) { const w = [[.15 * s, .42], [.27 * s, .36], [.33 * s, .16], [.3 * s, -.1], [.2 * s, -.2], [.13 * s, -.04], [.12 * s, .2]], o = p.form(w, '#dcefd8', { m: .03, w: 1.1 }); p.clip(o, () => { for (let k = 0; k < 4; k++) p.pen([[(.15 + k * .02) * s, .4], [(.2 + k * .03) * s, .14], [(.17 + k * .03) * s, -.18]], .7, '#5f9a6a', .8); }); } }); },
  },
};
function TIGERED(R, T, S, p) { for (let n = 1; n <= 13; n++) { const t = T(n); p.dab(R.band(t + .011, t + .033, -1.2, 1.2, .004), '#f2c21c', 1); p.dab(R.band(t - .014, t + .01, -1.2, 1.2, .004), '#231f22', .97); p.dab(R.band(t + .033, t + .04, -1.2, 1.2, .004), '#231f22', .9); p.dab(R.band(t - .026, t - .02, -1.2, 1.2, .004), '#231f22', .8); } }
const MASK = (p) => { const o = p.ball(0, 0, .86, 1, '#f4efd2', { m: .02 }); p.clip(o, () => { for (const r of [.93, .62, .3]) p.pen([[-.5 + r * .3, r + .1], [r * .9, .2], [r * .8, -.4], [-.1, -r - .1]], 3, '#231f22', .95, { lift: 0 }); }); p.dab(oval(.62, -.3, .09), '#120e10'); };
function PARSLEY(R, T, S, p) { for (let n = 1; n <= 13; n++) { const t = T(n); p.dab(R.band(t - .014, t + .014, -.75, 1.2, .003), '#1d1a1e', .96); for (const v of [.78, .3, -.2, -.6]) p.dab(oval(...R.F(t + .004, v), .0125, .0105), '#f0b32e'); p.dab(R.band(t + .031, t + .038, -.9, 1.2, .003), '#1d1a1e', n > 1 ? .75 : 0); } }
/** A stalked knob with a few black points: cecropia's ornaments. */
function knob(p, R, S, T, n, v, l, r, c) { const [x, y] = S(n, v), a = R.A(T(n)) + PI / 2 * (v > .9 ? 1 : v > 0 ? .8 : -.3), [ex, ey] = [x + cos(a) * l * .7, y + sin(a) * l * .7]; p.pen([[x, y], [(x + ex) / 2, (y + ey) / 2], [ex, ey]], r * 230, mix(c, '#e9f0c8', .35), .9, { lift: 0 }); p.ball(ex, ey, r, r, c, { m: r * .6, w: .8 }); for (let k = -2; k <= 2; k++) p.hair(ex + cos(a + k * .6) * r * .7, ey + sin(a + k * .6) * r * .7, a + k * .6, r * .9, INK, .9); }
/** The woolly bear at full stretch: black at both ends, rust between. */
function WOOLLY(p, pts, w) { const R = ribbon(pts, (t) => w * (.62 + .4 * sin(PI * min(1, t * .9 + .06)) ** .5)), rust = (t) => t > .33 && t < .74, o = poly(R.all()); p.clear(o); p.tint(o, '#2a2427'); p.clip(o, () => p.tint(R.band(.33, .74), '#b8602a', 1)); for (let pass = 0; pass < 3; pass++) for (let k = 0; k < 330; k++) { const t = p.u(.0, 1), v = p.u(-1, 1) * (1 - pass * .14), [x, y] = R.F(t, v * .9), a = R.A(t) + PI / 2 * v + (t < .1 ? .7 : t > .9 ? -.7 : 0) * (v < 0 ? -1 : 1) + p.j(.45), edge = p.j(.04), c = rust(t + edge) ? ['#b8602a', '#d98240', '#8a4420', '#e6a05c'][k % 4] : ['#2a2427', '#171416', '#463c40', '#2a2427'][k % 4]; p.hair(x, y, a, p.u(.045, .078), c, .95, p.j(.3), p.ink || !rust(t + edge) ? .9 : .28); } const [x, y] = R.F(1, -.1); p.ball(x + .014, y, .036, .042, '#1d181b', { m: .012 }); p.shine(oval(x + .012, y + .02, .009), .7); for (let k = 0; k < 14; k++) p.hair(x + p.j(.02), y + .03, p.u(.4, 2), .05, '#2a2427', .9); }
/** A lady beetle pupa, seen from above, glued down at the lower end. */
function PUPADOME(p, c, full) { const o = p.form([[0, .42], [.16, .4], [.29, .24], [.33, .02], [.25, -.2], [.12, -.36], [-.12, -.36], [-.25, -.2], [-.33, .02], [-.29, .24], [-.16, .4]], c, { m: .06, w: 1.25 }); p.clip(o, () => { p.pen([[-.3, .16], [0, .12], [.3, .16]], 1, INK, .7); for (let k = 0; k < 5; k++) p.pen([[-.34, .04 - k * .08], [0, 0 - k * .08], [.34, .04 - k * .08]], .8, INK, .55); if (full) { for (let k = 0; k < 5; k++) for (const s of [-1, 1]) p.dab(oval((.1 - k * .012) * s, .06 - k * .08, .042, .026), '#1d1a1e'); for (const s of [-1, 1]) { p.dab(oval(.1 * s, .3, .036, .03), '#1d1a1e'); p.dab(oval(.05 * s, .2, .03, .022), '#1d1a1e'); } } }); for (const s of [-1, 1]) { p.form([[.17 * s, .16], [.3 * s, .14], [.33 * s, -.04], [.24 * s, -.16], [.15 * s, -.04]], mix(c, '#c9602a', full ? .2 : 0), { m: .02, w: 1 }); if (full) p.dab(oval(.25 * s, .02, .03, .04), '#1d1a1e'); } p.shine(ell(-.12, .26, .05, .03, .5), .6); }
const aphidleaf = (p, pts, w) => leaf(p, pts, w, '#94b85e', { peak: .42, blunt: .75, veins: 7, slant: .2, teeth: .02 });
const oakleaf = (p, pts, w) => { const lobe = (t) => .62 + .38 * sin(t * PI * 9 - 1.2), R = ribbon(pts, (t) => max(.004, w * (t < .1 ? .16 : sin(PI * min(1, (t - .04) / .98)) ** .55 * (.55 + .45 * min(1, t * 1.6)) * lobe(t)))), all = every(R.all(), 2), o = poly(all), c = '#85a850'; p.clear(o); p.tint(o, c); p.clip(o, () => { p.tint(R.band(0, 1, -1.3, 0), '#4a7a4a', .25); p.round(o, c, .03); for (let k = 1; k < 5; k++) for (const s of [-1, 1]) p.pen([R.F(k * .2 - .08, 0), R.F(k * .2 + .02, .5 * s), R.F(k * .2 + .08, .92 * s)], .9, p.ink ? '#d9e2a0' : INK, .75); p.pen(R.side(0, 0, .98, 8), 2.4, p.ink ? '#d9e2a0' : INK, .9, { lift: .8 }); }); p.pen(all, 1, INK, .85, { closed: true }); return R; };
const mantisstem = (p, x = 0) => { stem(p, [[x - .12, -.52], [x - .06, -.2], [x - .02, .16], [x + .05, .52]], .036, .024, '#a58a5c'); for (const [y, s] of [[-.34, -1], [.38, 1]]) stem(p, [[x + (y < 0 ? -.088 : .026), y], [x + (y < 0 ? -.088 : .026) + .12 * s, y + .08], [x + (y < 0 ? -.088 : .026) + .2 * s, y + .1]], .014, .006, '#a58a5c'); };
/** The mantis's egg case. wet: just laid, still white foam. */
function FOAM(p, x, y, s, rot, c, wet) { p.at(x, y, s, rot, () => { const o = p.form([[-.36, .02], [-.32, .2], [-.12, .31], [.14, .3], [.34, .2], [.42, .02], [.34, -.22], [.12, -.33], [-.14, -.32], [-.32, -.2]], c, { m: .07, w: 1.3 }), d = wet ? '#b8a270' : '#5a3a20'; p.clip(o, () => { for (let k = 0; k < 15; k++) { const q = -.42 + k * .062; p.pen([[q - .03, .34], [q + .015, .14], [q + .03, 0], [q + .015, -.14], [q - .03, -.34]], .8, d, .75); p.pen([[q + .02, .3], [q + .05, .1]], .6, p.ink ? '#f6e6c0' : INK, p.ink ? .8 : .3); } const r = area([[-.42, .04], [0, .065], [.46, .045], [.46, -.045], [0, -.065], [-.42, -.04]]); p.tint(r, wet ? '#fbf6e6' : '#ddb983'); p.pen([[-.42, .04], [0, .065], [.46, .045]], .8, d); p.pen([[-.42, -.04], [0, -.065], [.46, -.045]], .8, d); for (let k = 0; k < 15; k++) p.pen([[-.4 + k * .058, .05], [-.37 + k * .058, 0], [-.4 + k * .058, -.05]], .7, d, .8); }); if (wet) for (let k = 0; k < 22; k++) { const a = p.r() * 6.283; p.ball(cos(a) * .37, sin(a) * .3, p.u(.02, .04), p.u(.02, .035), '#fdfaf0', { w: .6, m: .008 }); } }); }
const grassy = (p) => { p.mist(0, -.4, .45, .1, '#a9bf6c', .4); grass(p, -.42, .42, -.44, 26, .5); stem(p, [[-.52, -.26], [-.1, -.18], [.5, .06]], .026, .016, '#93b05c'); leaf(p, [[-.3, -.23], [-.4, -.02], [-.44, .2]], .04, '#93b55a', { veins: 4 }); leaf(p, [[.3, -.03], [.42, -.18], [.5, -.36]], .04, '#93b55a', { veins: 4 }); };

/** One stage, as a Pen with a square box from -.55 to .55. `ink` false gives the pencil. Null if there is no such drawing
 *  ('adult', 'winter' and 'away' are drawn elsewhere). */
function drawStage(name, stage, ink = true) {
  const f = STAGES[name] && STAGES[name][stage]; if (!f) return null;
  let seed = 7; for (const c of name + stage) seed = (seed * 31 + c.charCodeAt(0)) % 9973; const p = new Hand(ink, seed); f(p); return p;
}
return { STAGES, drawStage };
})();
