// One insect's year. LIFE says what stage each of sixteen species is in on every day from 1 March (60) to the end of
// February (424; above 365 is next year), following one line of descent in northern Illinois and southern Wisconsin.
// Facts only: the drawings are in stages.ts, which is large and loads when an insect is first opened.
//
// Dates are middle-of-the-road ones from regional sources; a warm or cold spring moves the early ones by two weeks.
// Where a species has several broods, the last one shown is always the one that meets the winter.

/** A stage that stages.ts draws. */
export type DrawnStage =
  | 'egg' | 'young1' | 'young2' | 'young3' | 'hang' | 'pupa' | 'pupabrown' | 'bed' | 'cocoon' | 'emerging' | 'laying'
  | 'nest' | 'colony';

/** The rest are pictures the page already has: the grown insect, its winter form, or an empty place ('away': out of the
 *  region). */
export type Stage = DrawnStage | 'adult' | 'winter' | 'away';

export interface Moment {
  /** The first day of it. It lasts until the next one in the list. */
  from: number;
  stage: Stage;
  /** One plain sentence, 90 characters at most, true for that stage at that date. */
  say: string;
}

export const FIRST_DAY = 60;
export const LAST_DAY = 424;

export const LIFE = {
  // Two rounds are drawn out of three or so: the first egg of the year, and the round that will fly to Mexico.
  Monarch: [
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
  Viceroy: [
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
    { from: 147, stage: 'emerging',
      say: 'It pushes out of the loose end of the silk in the morning and hangs to dry.' },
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
    { from: 292, stage: 'winter',
      say: 'The new queen has dug in. Her mother and all the workers die with the frosts.' },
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
} satisfies Record<string, readonly Moment[]>;

/** A species whose year is known. Names are those of species.ts. */
export type LifeName = keyof typeof LIFE;

export const hasLife = (name: string): name is LifeName => Object.hasOwn(LIFE, name);

/** What a species is doing on a day (an earlier one than 60 counts as next year), with its place in the list. Null for
 *  a species whose year is not known. */
export function lifeAt(name: string, day: number): (Moment & { index: number }) | null {
  if (!hasLife(name)) return null;
  const moments: readonly Moment[] = LIFE[name];
  const date = day < FIRST_DAY ? day + 365 : day;
  const index = Math.max(0, moments.filter((moment) => moment.from <= date).length - 1);
  return { ...moments[index]!, index };
}
