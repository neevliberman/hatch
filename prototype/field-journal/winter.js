// Winter: the meadow looks empty, but nearly every insect is still in it, as an egg, a cocoon, a grub or a sleeping
// adult. WINTER says how each species in CAST spends the cold (Midwest, about 40 to 45 N); HIDES draws the hiding place.
//   as:    a drawing in HIDES, or 'away' for those that leave, or that die back here and return from the south
//   where: a place, to follow "Look" or stand alone.   say: one plain sentence, 90 characters at most.
// Where guides disagree or nobody has looked closely, the sentence is general on purpose.
const WINTER = {
  // butterflies
  'Monarch': { as: 'away', where: 'the mountain fir forests of central Mexico', say: 'Clustered by the million on fir trees, 2,000 miles from here.' },
  'Viceroy': { as: 'rolledleaf', where: 'on a bare willow twig', say: 'A tiny caterpillar, asleep in a leaf it rolled and tied to the twig with silk.' },
  'Red Admiral': { as: 'away', where: 'the southern states', say: 'Few survive a hard winter here; new ones fly up from the south in spring.' },
  'Mourning Cloak': { as: 'bark', where: 'behind loose bark', say: 'A sleeping adult, often the first butterfly out on a warm day in March.' },
  'Tiger Swallowtail': { as: 'girdle', where: 'on a trunk or among fallen leaves', say: 'A chrysalis like a stub of broken twig, held by one loop of silk.' },
  'Black Swallowtail': { as: 'girdle', where: 'on a dry stem', say: 'A chrysalis leaning out from its stem in a sling of silk.' },
  'Spicebush Swallowtail': { as: 'girdle', where: 'on a twig or stem near spicebush', say: 'A chrysalis shaped like a curled dead leaf, tied on with silk.' },
  'Pipevine Swallowtail': { as: 'girdle', where: 'on a stem, trunk or rock face', say: 'A chrysalis with a wavy back, slung in silk until its vines leaf out.' },
  'Zebra Swallowtail': { as: 'girdle', where: 'near a pawpaw thicket', say: 'A small chrysalis the shape of a folded leaf, waiting for the pawpaws.' },
  'Giant Swallowtail': { as: 'girdle', where: 'on a woody stem', say: 'A chrysalis like a bit of lichened bark, leaning in its silk sling.' },
  'Cabbage White': { as: 'girdle', where: 'on a stem, fence or wall', say: 'A chrysalis with one thread around its waist, near last year’s cabbages.' },
  'Orange Sulphur': { as: 'caterpillar', where: 'low in clover and alfalfa', say: 'A green caterpillar or a chrysalis, waiting low in the clover.' },
  'Clouded Sulphur': { as: 'caterpillar', where: 'low in the clover', say: 'A small green caterpillar or a chrysalis, down among the clover stems.' },
  'Pearl Crescent': { as: 'caterpillar', where: 'under dead leaves near asters', say: 'A half-grown caterpillar, asleep at the foot of the asters.' },
  'Silvery Checkerspot': { as: 'caterpillar', where: 'in the litter under sunflowers', say: 'A small bristly caterpillar that has stopped a third of the way through.' },
  'Silver-spotted Skipper': { as: 'litter', where: 'among fallen leaves', say: 'A brown chrysalis in a loose wrap of leaves and silk.' },
  'Zabulon Skipper': { as: 'caterpillar', where: 'at the base of woodland grasses', say: 'A caterpillar, tucked down in the grass it was eating.' },
  'Peck’s Skipper': { as: 'caterpillar', where: 'at the roots of the grass', say: 'A caterpillar or a chrysalis, too low for the mower to have found.' },
  'Fiery Skipper': { as: 'away', where: 'the southern states', say: 'None live through winter here; new ones drift north each summer.' },
  'Juvenal’s Duskywing': { as: 'caterpillar', where: 'under an oak, in fallen leaves', say: 'A full-grown caterpillar in a leaf shelter that fell with the oak leaves.' },
  'Eastern Tailed-Blue': { as: 'caterpillar', where: 'in dry clover or a wild pea pod', say: 'A full-grown caterpillar the size of a grain of rice, sometimes inside a pod.' },
  'Spring Azure': { as: 'litter', where: 'under last year’s leaves', say: 'A small round chrysalis, ready to open before the trees leaf out.' },
  'Summer Azure': { as: 'litter', where: 'under last year’s leaves', say: 'A small round chrysalis, asleep since summer’s end.' },
  'Eastern Pine Elfin': { as: 'litter', where: 'at the foot of a pine', say: 'A small dark chrysalis under the needles, months ahead of its April flight.' },
  'Gray Hairstreak': { as: 'litter', where: 'among fallen leaves', say: 'A small speckled chrysalis, down in the litter.' },
  'Eastern Comma': { as: 'bark', where: 'behind bark or in a hollow log', say: 'A sleeping adult; shut, its wings pass for a torn dead leaf.' },
  'Question Mark': { as: 'bark', where: 'in a hollow log or behind bark', say: 'A sleeping adult, though many of its kind go south for the winter.' },
  'Compton Tortoiseshell': { as: 'bark', where: 'behind bark or under the eaves', say: 'A sleeping adult, full of its own antifreeze, sometimes with company.' },
  'Milbert’s Tortoiseshell': { as: 'bark', where: 'behind bark or in a shed', say: 'A sleeping adult, sometimes one of a small group.' },
  'Painted Lady': { as: 'away', where: 'the deserts of the Southwest and Mexico', say: 'None live through winter here; their descendants fly back up in spring.' },
  'American Lady': { as: 'away', where: 'the southern states', say: 'Too cold for it here; new ones fly up from the south each spring.' },
  'Great Spangled Fritillary': { as: 'caterpillar', where: 'in the litter near violets', say: 'A caterpillar smaller than a comma; it hatched in fall and has not eaten yet.' },
  'Variegated Fritillary': { as: 'away', where: 'the southern states', say: 'It lives through winter in the south and spreads north again each summer.' },
  'Meadow Fritillary': { as: 'caterpillar', where: 'in the litter near violets', say: 'A half-grown caterpillar, waiting for the first violet leaves.' },
  'Common Buckeye': { as: 'away', where: 'the Deep South', say: 'No stage of it survives our cold; new ones arrive by early summer.' },
  'Red-spotted Purple': { as: 'rolledleaf', where: 'on a bare cherry twig', say: 'A tiny caterpillar inside a rolled leaf tip, tied on so it cannot fall.' },
  'Hackberry Emperor': { as: 'caterpillar', where: 'in curled leaves under a hackberry', say: 'A brown half-grown caterpillar, often sharing its dead leaf with others.' },
  'Northern Pearly-eye': { as: 'caterpillar', where: 'by woodland grasses', say: 'A half-grown caterpillar at the foot of the grass it feeds on.' },
  'Little Wood Satyr': { as: 'caterpillar', where: 'at the base of the grass', say: 'A caterpillar more than half grown, lying low in the grass.' },
  'Common Wood-Nymph': { as: 'caterpillar', where: 'at the base of the grass', say: 'A newly hatched caterpillar that will not take a bite until spring.' },
  // moths
  'Luna Moth': { as: 'leafcocoon', where: 'on the ground under a hickory or birch', say: 'A papery cocoon in a fallen leaf; the pupa inside may wriggle if held.' },
  'Polyphemus Moth': { as: 'leafcocoon', where: 'on the ground, or hung from a twig', say: 'A tough oval cocoon with a dead leaf glued around it.' },
  'Cecropia Moth': { as: 'cocoon', where: 'along a bare twig', say: 'A brown silk cocoon with a second one inside, bound fast along the twig.' },
  'Imperial Moth': { as: 'pupa', where: 'in the soil under its tree', say: 'A bare dark pupa in a small room it dug. It spins no cocoon.' },
  'Rosy Maple Moth': { as: 'pupa', where: 'in the soil under a maple', say: 'A small dark pupa. The pink and yellow come later.' },
  'White-lined Sphinx': { as: 'away', where: 'the south and Southwest', say: 'Few if any pupae survive the cold here; most fly up from the south.' },
  'Snowberry Clearwing': { as: 'feltcocoon', where: 'in leaf litter near honeysuckle', say: 'A brown pupa in a thin cocoon, under the leaves.' },
  'Isabella Tiger Moth': { as: 'woollybear', where: 'curled under a log or leaves', say: 'The woolly bear. It can freeze through and thaw out alive.' },
  'Virginian Tiger Moth': { as: 'feltcocoon', where: 'in the leaf litter', say: 'A pupa in a cocoon felted from its own caterpillar hairs.' },
  'Giant Leopard Moth': { as: 'woollybear', where: 'under loose bark or a log', say: 'A black bristly caterpillar, showing red rings when it curls up.' },
  'Virginia Ctenucha': { as: 'caterpillar', where: 'at the base of the grass', say: 'A furry caterpillar, up and feeding again as soon as the snow goes.' },
  'Yellow-collared Scape Moth': { as: 'caterpillar', where: 'down among the grass stems', say: 'Most likely a hairy caterpillar, low in the grass.' },
  'Eight-spotted Forester': { as: 'woodpupa', where: 'in rotten wood or soil near grapevines', say: 'A pupa in a little room the caterpillar chewed for itself.' },
  'Grapevine Epimenis': { as: 'woodpupa', where: 'in soft dead wood near grapevines', say: 'A pupa in a tunnel, there since the start of last summer.' },
  'Banded Tussock Moth': { as: 'feltcocoon', where: 'in the leaf litter', say: 'A gray cocoon like a scrap of felt, made of its own hairs.' },
  'Milkweed Tussock Moth': { as: 'feltcocoon', where: 'in the litter near milkweed', say: 'A pupa in a gray hairy cocoon, under the leaves.' },
  'Eastern Tent Moth': { as: 'eggband', where: 'around a cherry twig', say: 'A shiny band of eggs. The caterpillars inside are already formed.' },
  'Spongy Moth': { as: 'eggmass', where: 'on a tree trunk', say: 'Hundreds of eggs under a tan pad of the mother’s own hairs.' },
  'Ailanthus Webworm Moth': { as: 'away', where: 'the far south', say: 'It probably cannot last the winter here; new ones spread north each year.' },
  'American Dagger': { as: 'feltcocoon', where: 'on the ground, under leaves or bark', say: 'A pupa in a cocoon of silk and yellow caterpillar hair.' },
  'Green Cloverworm Moth': { as: 'away', where: 'the southern states', say: 'Most of the north is too cold for it; moths fly up again in spring.' },
  'Fall Webworm Moth': { as: 'feltcocoon', where: 'under leaves or bark, near its tree', say: 'A brown pupa in a flimsy cocoon. The big webs above it are empty.' },
  'Pale Beauty': { as: 'twigcaterpillar', where: 'flat against the bark of a twig', say: 'A gray caterpillar, out in the open, trusting that you see only bark.' },
  'Chickweed Geometer': { as: 'litter', where: 'at ground level, near chickweed', say: 'A small pupa, close to the weeds it ate.' },
  'Tulip-tree Beauty': { as: 'litter', where: 'on the ground near its tree', say: 'A brown pupa, under the leaves of the tree that fed it.' },
  'Large Maple Spanworm Moth': { as: 'eggs', where: 'somewhere in the woods', say: 'As an egg, by most accounts, though not every guide agrees.' },
  'Large Lace-border': { as: 'caterpillar', where: 'in the litter and low plants', say: 'A thin twig-like caterpillar, part grown.' },
  'Half-wing Moth': { as: 'litter', where: 'in leaf litter or loose soil', say: 'A pupa nearly due: the moths come out before winter is quite over.' },
  'Speckled Green Fruitworm Moth': { as: 'pupa', where: 'in the soil under the trees', say: 'A pupa in the soil, and one of the first moths out in spring.' },
  'White-dotted Prominent': { as: 'pupa', where: 'in the soil under an oak', say: 'A pupa at the foot of the tree its caterpillar ate from.' },
  'White Underwing': { as: 'eggs', where: 'in the bark of a poplar or aspen', say: 'Eggs in the cracks of the bark, set to hatch as the leaves open.' },
  // bees and wasps
  'Common Eastern Bumble Bee': { as: 'burrow', where: 'a few inches down in loose soil', say: 'A young queen, alone. Next summer’s whole colony depends on her.' },
  'Brown-belted Bumble Bee': { as: 'burrow', where: 'in a small hole in the soil', say: 'A mated queen, asleep alone. The rest of her colony died in fall.' },
  'Two-spotted Bumble Bee': { as: 'burrow', where: 'in a small hole in the soil', say: 'A queen who went to bed early; she will be among the first bees up.' },
  'Tricolored Bumble Bee': { as: 'burrow', where: 'in loose soil on a shady bank', say: 'A sleeping queen in a hollow hardly bigger than she is.' },
  'American Bumble Bee': { as: 'burrow', where: 'in a small hole in the soil', say: 'A sleeping queen. Her kind has grown scarce, so each one counts.' },
  'Eastern Carpenter Bee': { as: 'gallery', where: 'in its tunnels in dry wood', say: 'Young adults, packed end to end in the tunnel where they were raised.' },
  'Western Honey Bee': { as: 'hive', where: 'in a hive or hollow tree', say: 'Wide awake. Thousands shiver in a ball around the queen to keep her warm.' },
  'Cellophane Bee': { as: 'cell', where: 'underground, below its small mound', say: 'A finished bee in a waterproof cell, waiting for the first maple flowers.' },
  'Two-spotted Longhorn Bee': { as: 'cell', where: 'underground, in the nest it hatched in', say: 'A full-fed grub in a cell its mother dug and never saw again.' },
  'Northern Paper Wasp': { as: 'crevice', where: 'behind bark or in a wall crack', say: 'Next year’s queens. The paper nest is empty and will not be used again.' },
  'European Paper Wasp': { as: 'crevice', where: 'in a wall, attic or hollow', say: 'Mated queens, often tucked in together out of the wind.' },
  'Eastern Yellowjacket': { as: 'crevice', where: 'under bark or a rotting log', say: 'One young queen, alone. Every worker died with the first hard frosts.' },
  'Bald-faced Hornet': { as: 'crevice', where: 'under bark or in a rotten log', say: 'A sleeping queen. The big gray nest in the tree is empty.' },
  'Eastern Cicada-killer': { as: 'cell', where: 'deep in sandy soil', say: 'A grub in a brown cocoon, among what is left of its cicadas.' },
  'Great Golden Digger Wasp': { as: 'cell', where: 'in the soil, down an old burrow', say: 'A grub, fed on katydids last summer, waiting to become a wasp.' },
  'Blue-winged Scoliid Wasp': { as: 'cell', where: 'under the lawn', say: 'A grub in a cocoon, beside the skin of the beetle grub it ate.' },
  'Black Carpenter Ant': { as: 'gallery', where: 'deep in a dead tree', say: 'The whole colony, still and cold, packed around the queen in the wood.' },
  'Winter Ant': { as: 'gallery', art: 'antnest', where: 'in deep nests under oaks', say: 'Awake: it sleeps through summer instead and feeds on mild winter days.' },
  // flies
  'Narrow-headed Marsh Fly': { as: 'pupa', where: 'in wet mud and rotting leaves', say: 'Probably as young in the mud; no one has written much about its winter.' },
  'Black-shouldered Drone Fly': { as: 'pupa', where: 'near muddy, leafy water', say: 'Probably as young in or near its pool; its winter is little studied.' },
  'Margined Calligrapher': { as: 'pupa', where: 'in the soil or on dead plants', say: 'A pupa in a teardrop case, made from its own last skin.' },
  'Eastern Calligrapher': { as: 'pupa', where: 'in the soil or on dead plants', say: 'A pupa in a small tan case, shaped like a teardrop.' },
  'Greater Bee Fly': { as: 'pupa', where: 'underground, in a wild bee’s nest', say: 'A pupa in the nest of the bee whose young it ate.' },
  // beetles
  'Asian Lady Beetle': { as: 'cluster', where: 'in wall cracks, attics and window frames', say: 'Hundreds of adults in a heap, often indoors, waiting for a warm day.' },
  'Seven-spotted Lady Beetle': { as: 'cluster', where: 'under leaves at the base of a plant', say: 'Adults huddled in small groups, out of the wind.' },
  'Spotted Pink Lady Beetle': { as: 'cluster', where: 'in litter at the edge of a field', say: 'Adults, sometimes hundreds together, under the leaves by a woodland edge.' },
  'Six-spotted Tiger Beetle': { as: 'burrow', where: 'in a burrow in a woodland path', say: 'A finished adult, already bright green, sitting in the dark until spring.' },
  'Bronzed Tiger Beetle': { as: 'burrow', where: 'in a sandy bank above the water', say: 'An adult, asleep in a hole it dug for itself in the sand.' },
  'Japanese Beetle': { as: 'grub', where: 'under the lawn, below the frost', say: 'A white grub, curled up inches down until the grass grows again.' },
  'Green June Beetle': { as: 'grub', where: 'deep in grassy soil', say: 'A fat grub. In spring it will crawl about on its back.' },
  'Grapevine Beetle': { as: 'wood', where: 'in a rotting stump', say: 'A grub in the soft wood, where it can spend two winters.' },
  'Goldenrod Soldier Beetle': { as: 'softgrub', where: 'in the soil and litter', say: 'A dark velvety larva, down in the soil until it warms.' },
  'Margined Leatherwing': { as: 'softgrub', where: 'in the soil and litter', say: 'A soft velvety larva that hunts other small creatures in the litter.' },
  'Red Milkweed Beetle': { as: 'root', art: 'rootgrub', where: 'in the roots of milkweed', say: 'A grub, down among the milkweed roots it feeds on.' },
  'White-spotted Sawyer': { as: 'wood', where: 'inside a dead pine', say: 'A grub in its tunnel. In summer you can hear them chewing.' },
  'Locust Borer': { as: 'wood', where: 'just under the bark of a black locust', say: 'A grub that has barely begun; it will tunnel into the wood in spring.' },
  'Winter Firefly': { as: 'crevice', where: 'in the bark of a big tree', say: 'An adult, clinging in a furrow of bark; on mild days it walks about.' },
  'Big Dipper Firefly': { as: 'glow', where: 'in the soil', say: 'A larva that hunts worms underground, and can already glow.' },
  'Black Firefly': { as: 'glow', where: 'in damp soil or a rotten log', say: 'A larva with a small glow it will lose when it grows up.' },
  'Spotted Cucumber Beetle': { as: 'away', where: 'the southern states', say: 'Few survive the cold here; most fly up from the south in spring.' },
  'Dogbane Leaf Beetle': { as: 'grub', where: 'in the soil by dogbane roots', say: 'Underground near the dogbane, by most accounts still a grub.' },
  'Swamp Milkweed Leaf Beetle': { as: 'leafbed', where: 'under leaves near milkweed', say: 'A sleeping adult; no other stage of it can last the winter.' },
  'Horned Passalus': { as: 'gallery', where: 'inside a rotting log', say: 'A family at home: young adults spend the winter in their parents’ tunnels.' },
  'Reddish-brown Stag Beetle': { as: 'wood', where: 'in a rotting log or stump', say: 'A pale curled grub, some way through years of eating old wood.' },
  'American Carrion Beetle': { as: 'leafbed', where: 'under litter and loose soil', say: 'A sleeping adult, under the leaves.' },
  // bugs
  'Eastern Boxelder Bug': { as: 'cluster', where: 'in cracks of walls and bark', say: 'Adults packed together, coming out to sun themselves on mild days.' },
  'Large Milkweed Bug': { as: 'away', where: 'the southern states', say: 'It cannot take our cold. Adults fly south, following the milkweed.' },
  'Small Milkweed Bug': { as: 'leafbed', where: 'under leaves near milkweed', say: 'A sleeping adult that stays, unlike its larger cousin.' },
  'Western Conifer Seed Bug': { as: 'crevice', where: 'behind bark, or in your attic', say: 'A sleeping adult that will fly back to the pines in spring.' },
  'Wheel Bug': { as: 'eggs', where: 'on a trunk or branch', say: 'A tight block of eggs like tiny brown bottles. The adults are all gone.' },
  'Pale Green Assassin Bug': { as: 'leafbed', where: 'among fallen leaves', say: 'Nearly grown but still wingless, asleep under the leaves.' },
  'Brown Marmorated Stink Bug': { as: 'crevice', where: 'under bark, or behind a curtain', say: 'A sleeping adult, in a dead tree or in your house.' },
  'Green Stink Bug': { as: 'leafbed', where: 'under leaves in the woods', say: 'A sleeping adult, often browner now than it was in summer.' },
  'Scissor Grinder Cicada': { as: 'root', where: 'in the soil, on a tree root', say: 'A nymph sipping from a root. It will be years down there in all.' },
  // dragonflies and damselflies
  'Common Whitetail': { as: 'nymph', where: 'in the mud of a pond', say: 'A stout nymph, half buried in the mud under the ice.' },
  'Twelve-spotted Skimmer': { as: 'nymph', where: 'on the bottom of a pond', say: 'A nymph among the dead weeds, slow with the cold but alive.' },
  'Widow Skimmer': { as: 'nymph', where: 'on the bottom of a pond', say: 'A hairy brown nymph, lying in the silt under the ice.' },
  'Slaty Skimmer': { as: 'nymph', where: 'at the bottom of a wooded pond', say: 'A nymph under the ice, among sunken leaves.' },
  'Chalk-fronted Corporal': { as: 'nymph', where: 'in a boggy lake', say: 'A nymph nearly ready; it will be one of spring’s first dragonflies.' },
  'Common Green Darner': { as: 'away', where: 'the Gulf states, Mexico and beyond', say: 'Many flew south in fall. Others stayed, as nymphs under the pond ice.' },
  'Eastern Pondhawk': { as: 'nymph', where: 'among weeds in a pond', say: 'A green-brown nymph in the pondweed, under the ice.' },
  'Blue Dasher': { as: 'nymph', where: 'among weeds in a pond', say: 'A small nymph in the weeds, under the ice.' },
  'Autumn Meadowhawk': { as: 'pondeggs', where: 'in mud and moss at the pond’s edge', say: 'Eggs, laid in the last warm days. High spring water will wake them.' },
  'Eastern Amberwing': { as: 'nymph', where: 'on the bottom of a warm pond', say: 'A very small nymph, down in the pond weeds.' },
  'Halloween Pennant': { as: 'nymph', where: 'in a weedy pond', say: 'A nymph under the ice, with its orange wings still to come.' },
  'Calico Pennant': { as: 'nymph', where: 'in a weedy pond', say: 'A small spiny nymph, clinging to the stems below the ice.' },
  'Ebony Jewelwing': { as: 'damsel', where: 'in roots at the edge of a stream', say: 'A long-legged nymph, holding on to roots in the current.' },
  'Eastern Forktail': { as: 'damsel', where: 'among pond weeds', say: 'A thin nymph that breathes through three leaf-shaped gills at its tail.' },
  'Fragile Forktail': { as: 'damsel', where: 'among pond weeds', say: 'A nymph as thin as a grass stem, waiting under the ice.' },
  'Blue-fronted Dancer': { as: 'damsel', where: 'in a slow river', say: 'A short brown nymph, among stones and sunken wood.' },
  // grasshoppers, katydids and mantises
  'Two-striped Grasshopper': { as: 'soileggs', where: 'an inch or two down in the soil', say: 'A packet of eggs in hard foam. No adult lives past the frosts.' },
  'Differential Grasshopper': { as: 'soileggs', where: 'in the soil of a weedy edge', say: 'A curved pod of eggs, pushed down into the soil in fall.' },
  'Green-striped Grasshopper': { as: 'hopper', where: 'at the base of the grass', say: 'A nearly grown youngster, out and hopping on the first mild days.' },
  'Carolina Grasshopper': { as: 'soileggs', where: 'in bare, packed soil', say: 'A pod of eggs under a dusty path like the ones it flies up from.' },
  'Common True Katydid': { as: 'eggs', where: 'in the bark of a tree', say: 'Flat gray eggs, tucked in the bark. No one is left to call.' },
  'Chinese Mantis': { as: 'eggcase', where: 'on a stiff stem', say: 'A hundred or more eggs in a round case of dried foam.' },
  'Carolina Mantis': { as: 'eggcase', where: 'on a twig or trunk', say: 'A long, flat case of eggs, striped down the middle.' },
};

// ---- the drawings ----
// Closed in a function: the small helpers here (twig, soil, snow ...) must not take names the page may want.
const { HIDES, drawHide, WINTER_PLANTS, WINTER_TALL } = (() => {
/** A Pen that can draw one thing inside another: `at` moves and scales, and keeps nib and pencil the same real width. */
class HidePen extends Pen {
  k = 1; q = 1;   // q < 1: a setting, sketched faintly in pencil so that the sleeper stands out
  rub = false;    // true: a first pass that only rubs out what lies behind each shape
  wash(path, c, a = 1) { if (!this.rub) return super.wash(path, c, this.ink ? a : a * this.q); const g = this.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(path); g.restore(); }
  hairs(...a) { if (!this.rub) super.hairs(...a); }
  at(x, y, s, rot, fn, nib = 1) {
    const { g, box: b, nib: n, k } = this; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, Math.abs(s));
    s = Math.abs(s); this.box = { x: -1.2, y: -1.2, w: 2.4, h: 2.4 }; this.nib = n / s * nib; this.k = k * s;
    fn(); this.box = b; this.nib = n; this.k = k; g.restore();
  }
  line(path, w = 1, c, a = 1) {
    if (this.rub) return; if (!this.ink) a *= this.q ** .7;
    if (this.ink || this.k === 1) return super.line(path, w, c, a);
    const g = this.g, e = this.k ** .8; for (let n = 0; n < 2; n++) { g.save(); g.translate(this.j(.006 / e), this.j(.006 / e)); g.strokeStyle = `rgba(66,62,68,${(.62 - .22 * n) * a})`; g.lineWidth = .0085 * Math.min(1.5, w) / e; g.stroke(path); g.restore(); }
  }
  /** An opaque shape: rubs out what is behind it, then washes and outlines. */
  solid(path, c, w = 1, a = 1) { const g = this.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(path); g.restore(); this.wash(path, c, a); if (w) this.line(path, w); return path; }
  /** A soft dark place, for depth: in a hollow, under a leaf. Falls only on what is painted, never on the paper. */
  shade(x, y, r, a = .5, c = '#2b1f1c') { const g = this.g; if (!this.ink) a *= .5; const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, rgba(c, a)); f.addColorStop(.55, rgba(c, a * .6)); f.addColorStop(1, rgba(c, 0)); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
  light(path, a = .5) { if (this.ink) { this.g.fillStyle = `rgba(255,253,246,${a})`; this.g.fill(path); } }
}

/** A tapering limb along a few points: widths at each end. */
function limb(pts, w0, w1) {
  const L = [], R = [], n = pts.length - 1;
  pts.forEach(([x, y], k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n, k + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (w0 + (w1 - w0) * k / n) / 2, nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); });
  return smooth([...L, ...R]);
}
const grain = (p, path, pts, w, n, c = '#1d1a1e', a = .45) => p.clip(path, () => { for (let k = 0; k < n; k++) { const o = (k + .5) / n * w - w / 2; p.line(seg(...pts.map(([x, y]) => [x + p.j(.006) + o * .4, y + o + p.j(.008)])), .6, c, a); } });

const SNOW = '#dfe8f1';
/** Snow lying along the top of something: `pts` run left to right on the surface, h is its depth. */
function snow(p, pts, h = .05) {
  const n = pts.length - 1, top = pts.map(([x, y], k) => [x, y + h * Math.sin(Math.PI * (k + .35) / (n + .7)) ** .6 * (.8 + p.r() * .45)]);
  const o = smooth([...top, ...pts.slice().reverse().map(([x, y], k) => [x, y - (k % 2 ? .012 : -.002)])]);
  p.solid(o, SNOW, .85); p.clip(o, () => p.wash(smooth([...pts.map(([x, y]) => [x, y + h * .32]), ...pts.slice().reverse().map(([x, y]) => [x, y - .03])]), '#a9bdd4', .7)); return o;
}
/** The ground cut open: snow on top, a few dead stems, dark soil with stones and rootlets, fading at a ragged edge. */
function soil(p, y = .27, c = '#8a6647') {
  p.q = .6;
  for (const [x, l, t] of [[-.4, .2, -.05], [-.33, .13, .04], [.36, .22, .06], [.42, .13, -.02], [.29, .11, -.04]]) p.line(seg([x, y - .02], [x + t * .4, y + l * .6], [x + t, y + l]), 1.3, '#9a7a45');
  const o = smooth([[-.5, y], [-.2, y + .02], [.12, y - .012], [.5, y + .01], [.5, -.1], [.46, -.37], [.3, -.47], [.05, -.52], [-.24, -.49], [-.43, -.37], [-.5, -.1]]);
  p.solid(o, c, 0);
  p.clip(o, () => {
    p.wash(smooth([[-.6, y + .06], [.6, y + .06], [.6, y - .09], [.2, y - .13], [-.2, y - .08], [-.6, y - .12]]), '#4e382b', .75);
    for (let k = 0; k < 46; k++) { const x = p.j(.52), v = y - .1 - p.r() * .7, r = .004 + p.r() * .008; p.wash(ell(x, v, r * 1.5, r), k % 3 ? '#4a3427' : '#c9a981', .8); }
    for (const [x, v, r] of [[-.4, -.02, .036], [.41, -.2, .045], [-.33, -.36, .04], [.26, -.41, .028], [.44, .06, .024]]) { const s = ell(x, v, r * 1.3, r, p.j(.5)); p.solid(s, '#b7a896', .8); }
    for (const x of [-.42, -.25, .2, .38]) { const s = p.j(.05); p.line(seg([x, y], [x + s, y - .09], [x + s * 2 + p.j(.03), y - .2]), .8, '#d9bd8e', .9); p.line(seg([x + s, y - .09], [x + s + .05, y - .15]), .6, '#d9bd8e', .8); }
  });
  p.line(o, .7, '#1d1a1e', .55);
  snow(p, [[-.51, y + .005], [-.36, y + .015], [-.18, y + .02], [0, y + .006], [.18, y - .008], [.36, y], [.51, y + .012]], .085); p.q = 1;
}
/** A smoothed-out hollow in the soil or wood, darker at the edges. */
function hollow(p, x, y, rx, ry, rot = 0, c = '#4d372c') { const o = ell(x, y, rx, ry, rot); p.solid(o, c, 1.2); p.clip(o, () => { p.shade(x, y + ry * .7, rx * 1.2, .55); for (let k = 0; k < 7; k++) p.line(ell(x + p.j(.01), y, rx * (.97 - k * .012), ry * (.97 - k * .015), rot), .5, '#c9a27a', .28); }); return o; }

const LEAF = {
  oak: [[0, .0], [.13, .03], [.2, .13], [.28, .13], [.31, .05], [.38, .07], [.44, .21], [.54, .21], [.55, .09], [.63, .09], [.7, .19], [.79, .16], [.79, .07], [.9, .08], [1, 0]],
  beech: [[0, 0], [.12, .1], [.32, .21], [.55, .22], [.78, .14], [1, 0]],
  willow: [[0, 0], [.2, .07], [.5, .1], [.8, .06], [1, 0]],
};
/** One dead leaf lying flat, stalk at (x, y), length l. */
function deadleaf(p, x, y, l, rot, kind = 'oak', c = '#b07a45') {
  p.at(x, y, l, rot, () => {
    const h = LEAF[kind], o = smooth([...h, ...h.slice(1, -1).reverse().map(([a, b]) => [a + .015, -b * .94])]);
    p.line(seg([-.16, -.03], [0, 0]), 2.2, '#5a3a24'); p.solid(o, c, 1);
    p.clip(o, () => { p.wash(smooth([[0, 0], [.5, .015], [1, 0], [1, -.4], [0, -.4]]), mix(c, '#4a2d1c', .45), .45); p.line(seg([0, 0], [.5, .012], [1, 0]), 1.2, '#4a2d1c', .9); for (let k = 1; k < 7; k++) for (const s of [-1, 1]) p.line(seg([k * .13, .005], [k * .13 + .07, .1 * s], [k * .13 + .15, .22 * s]), .6, '#4a2d1c', .75); });
  }, .85);
}
/** The floor of the wood in winter: snow scraped back from the fallen leaves. `under` is drawn beneath the last ones. */
function litter(p, under, cover = 1) {
  const bank = smooth([[-.5, -.12], [-.51, .06], [-.45, .2], [-.33, .27], [-.2, .37], [-.02, .4], [.12, .37], [.26, .36], [.4, .27], [.47, .12], [.51, -.06], [.49, -.24], [.4, -.38], [.22, -.46], [.04, -.47], [-.14, -.5], [-.33, -.44], [-.46, -.31]]), pit = smooth([[-.45, -.1], [-.37, .1], [-.24, .17], [-.12, .26], [.04, .23], [.2, .24], [.31, .13], [.43, .05], [.42, -.14], [.35, -.31], [.16, -.36], [.02, -.42], [-.2, -.37], [-.36, -.3]]);
  p.q = .45; p.solid(bank, SNOW, 0); p.line(bank, .9, '#5c6f86', .9); p.clip(bank, () => { p.wash(smooth([[-.6, -.15], [-.3, -.36], [0, -.42], [.3, -.36], [.6, -.15], [.5, -.6], [-.5, -.6]]), '#a9bdd4', .55); for (const [x, y] of [[-.3, .25], [-.14, .33], [.1, .33], [.29, .28], [.41, .14], [-.45, .04], [.46, -.1], [-.42, -.2]]) p.line(seg([x - .03, y], [x, y + .014], [x + .035, y + .004]), .7, '#7d93ad', .8); });
  p.solid(pit, '#4f3a2c', 0);
  for (const [x, y, l, r, k, c] of [[-.45, -.1, .46, .45, 'beech', '#c29a63'], [.44, -.12, .5, 2.72, 'oak', '#a56b3c'], [-.12, .05, .42, .45, 'oak', '#8f5c36'], [.1, .08, .42, 2.55, 'beech', '#b98a52'], [-.42, -.3, .5, .06, 'oak', '#a87444'], [.44, -.34, .46, 3.0, 'beech', '#bd8f58'], [-.18, -.38, .4, .1, 'willow', '#caa468']]) deadleaf(p, x, y, l, r, k, c);
  p.q = 1; p.shade(0, -.08, .42, .62); under(); p.q = .7;
  if (cover) { deadleaf(p, -.47, .08, .38, -.62, 'beech', '#c9995a'); deadleaf(p, .47, -.27, .4, 2.72, 'oak', '#b5713d'); }
  snow(p, [[-.42, .1], [-.34, .17], [-.24, .185], [-.12, .245], [.02, .23]], .075); snow(p, [[.1, .235], [.21, .24], [.31, .165], [.42, .1]], .065); p.q = 1;
}
/** A bare twig across the page, lower left to upper right, with buds. Returns its line. */
function twig(p, pts = [[-.51, -.22], [-.25, -.08], [.05, .02], [.28, .15], [.47, .31]], w = .05, c = '#7a5540') {
  const o = limb(pts, w, w * .62); p.solid(o, c, 1.2); grain(p, o, pts, w, 4);
  p.clip(o, () => { for (let k = 0; k < 14; k++) { const q = pts[1 + (k % (pts.length - 2))]; p.wash(ell(q[0] + p.j(.13), q[1] + p.j(.06), .007, .005), '#d8c0a0', 1); } }); return pts;
}
function bud(p, x, y, rot, l = .07, c = '#8a4a36') { p.at(x, y, l, rot, () => { const o = smooth([[-.1, -.2], [.4, -.27], [1, 0], [.4, .27], [-.1, .2]]); p.solid(o, c, 1); p.line(seg([.05, .2], [.3, 0], [.1, -.2]), .7); p.line(seg([.4, .22], [.6, 0], [.4, -.22]), .7); }); }
/** A slab of trunk: ridged gray bark. `open` lifts a flake off the middle and draws what is in the dark behind it. */
function trunk(p, open) {
  const o = smooth([[-.42, .48], [-.1, .5], [.22, .49], [.43, .49], [.42, .2], [.45, -.12], [.42, -.48], [.1, -.5], [-.2, -.48], [-.43, -.5], [-.45, -.2], [-.41, .16]]); p.q = .6;
  p.solid(o, '#8d7a69', 1.3);
  p.clip(o, () => { for (let k = 0; k < 11; k++) { const x = -.42 + k * .084; let y = .56; while (y > -.56) { const l = .16 + p.r() * .2, w = .02 + p.r() * .018, q = smooth([[x + p.j(.012), y], [x + w, y - l * .3], [x + w * .8 + p.j(.01), y - l * .75], [x, y - l], [x - w, y - l * .7], [x - w * .8, y - l * .25]]); p.wash(q, k % 2 ? '#a69482' : '#786557', .8); p.line(q, .75, '#1d1a1e', .7); y -= l + .015; } }
    for (let k = 0; k < 12; k++) p.wash(ell(p.j(.42), p.j(.5), .02 + p.r() * .02, .012 + p.r() * .012), k % 2 ? '#a9b48a' : '#c4c8a6', .6); }); p.q = 1;
  if (open) {
    const h = smooth([[-.23, .36], [0, .42], [.22, .37], [.29, .1], [.27, -.2], [.18, -.38], [-.05, -.42], [-.24, -.34], [-.3, -.08], [-.29, .18]]);
    p.solid(h, '#4a3830', 1.3); p.clip(h, () => { p.shade(-.12, .16, .5, .6); for (let k = 0; k < 8; k++) p.line(seg([-.26 + k * .08, .45], [-.25 + k * .08 + p.j(.02), 0], [-.26 + k * .08, -.45]), .6, '#b08d6c', .35); open(); });
    p.line(h, 1.2);
    const f = smooth([[-.31, .37], [-.2, .4], [-.17, .22], [-.2, .02], [-.16, -.18], [-.21, -.38], [-.33, -.36], [-.4, -.14], [-.38, .16]]);  // the flake, swung aside
    p.shade(-.14, .02, .2, .4); p.solid(f, '#9a8674', 1.4); p.clip(f, () => { for (let k = 0; k < 6; k++) p.line(seg([-.37 + k * .035, .4], [-.36 + k * .035 + p.j(.015), .02], [-.37 + k * .035, -.4]), .9, '#1d1a1e', .65); p.wash(ell(-.32, .14, .035, .05), '#a9b48a', .8); });
  }
  snow(p, [[-.45, .455], [-.26, .475], [-.06, .48], [.14, .465], [.3, .475], [.45, .455]], .055);
}
/** A log split lengthways to show a tunnel. */
function splitlog(p, inside, tunnel) {
  p.q = .55;
  const o = smooth([[-.5, .31], [-.2, .33], [.2, .31], [.5, .33], [.47, .12], [.51, -.05], [.48, -.2], [.5, -.32], [.2, -.34], [-.2, -.32], [-.5, -.34], [-.47, -.16], [-.51, .02], [-.48, .18]]);
  p.solid(o, '#6f5645', 1.3); p.clip(o, () => { for (let k = 0; k < 12; k++) p.line(seg([-.5 + k * .09, .34], [-.46 + k * .09, .25]), 1.1, '#1d1a1e', .7); for (let k = 0; k < 12; k++) p.line(seg([-.5 + k * .09, -.26], [-.47 + k * .09, -.37]), 1.1, '#1d1a1e', .7); });
  const w = smooth([[-.475, .235], [-.2, .26], [.2, .235], [.47, .255], [.45, .1], [.49, -.05], [.47, -.235], [.2, -.255], [-.2, -.24], [-.47, -.265], [-.45, -.12], [-.49, .03]]); p.solid(w, '#d2ae7d', 1);
  p.clip(w, () => { for (let k = 0; k < 15; k++) { const y = -.25 + k * .036; p.line(seg([-.56, y + p.j(.01)], [-.2, y + p.j(.014)], [.2, y + p.j(.014)], [.56, y + p.j(.01)]), .7, '#7a5333', .6); } });
  p.q = 1; const t = smooth(tunnel); p.g.save(); p.g.clip(w); p.solid(t, '#5a3e2c', 1.2); p.clip(t, () => { p.shade(0, .1, .5, .5); for (let k = 0; k < 40; k++) p.wash(ell(p.j(.45), -.03 + p.j(.15), .012, .006, p.j(1.5)), '#d8b583', .8); inside(); }); p.line(t, 1.1); p.g.restore(); p.line(w, 1);
  snow(p, [[-.505, .3], [-.36, .325], [-.16, .33], [.06, .32], [.26, .312], [.42, .325], [.505, .325]], .1);
}
/** A pond in section: ice, cold green water, weeds, mud. */
function pond(p, what) {
  const o = smooth([[-.49, .33], [-.1, .35], [.3, .33], [.49, .34], [.5, 0], [.45, -.36], [.26, -.48], [-.1, -.5], [-.4, -.42], [-.5, -.1]]);
  for (const [x, t, h] of [[-.42, .03, .52], [-.36, -.03, .46], [.42, .04, .53]]) p.line(seg([x, .3], [x + t * .5, .42], [x + t, h]), 2.2, '#a98a54');
  p.q = .6; p.solid(o, '#7fa3a2', 0); p.clip(o, () => {
    p.wash(smooth([[-.6, .1], [.6, .06], [.6, -.6], [-.6, -.6]]), '#4c7476', .55);
    for (const [x, h, s] of [[-.44, .5, .05], [-.35, .34, -.04], [.35, .42, .05], [.45, .56, -.05], [.27, .24, .03]]) { p.line(seg([x, -.42], [x + s, -.42 + h * .5], [x + s * .3, -.42 + h]), 1.3, '#5d6e3a'); for (let k = 1; k < 6; k++) for (const d of [-1, 1]) p.line(seg([x + s * Math.sin(k / 6 * 3), -.42 + h * k / 6], [x + s + .045 * d, -.4 + h * k / 6 + .03]), .9, '#6d8046', .9); }
    const m = smooth([[-.6, -.3], [-.3, -.34], [0, -.31], [.3, -.35], [.6, -.29], [.6, -.6], [-.6, -.6]]); p.wash(m, '#54463a'); p.line(m, .8, '#1d1a1e', .6);
    for (let k = 0; k < 26; k++) p.wash(ell(p.j(.5), -.36 - p.r() * .13, .012, .006, p.j(1)), '#a08a6c', .7);
  });
  p.line(o, .7, '#1d1a1e', .5); p.q = 1;
  what(); p.q = .7;
  const ice = smooth([[-.5, .36], [-.2, .37], [.2, .355], [.5, .365], [.51, .3], [.5, .245], [.2, .225], [-.16, .24], [-.5, .23], [-.515, .3]]); p.solid(ice, '#d3e4ec', 1.1);
  p.clip(ice, () => { p.wash(smooth([[-.6, .28], [.6, .28], [.6, .2], [-.6, .2]]), '#93b7c8', .7); for (const [x, d] of [[-.3, .09], [.05, -.07], [.34, .06]]) { p.line(seg([x, .37], [x + d * .4, .3], [x + d, .235]), .9, '#4d7288', .9); p.line(seg([x + d * .4, .3], [x + d * .4 + .05, .27]), .7, '#4d7288', .8); } for (const [x, y, r] of [[-.12, .27, .014], [-.08, .285, .009], [.2, .265, .013], [.24, .28, .008], [-.42, .27, .01]]) p.line(ell(x, y, r * 1.3, r), .7, '#4d7288', .9); });
  snow(p, [[-.5, .355], [-.38, .37], [-.2, .37], [-.04, .366]], .06); snow(p, [[.17, .352], [.34, .36], [.5, .36]], .05); p.q = 1;
}
/** One of the cast, wingless, seen from above with its own colours: scale s, turned. */
function beast(p, sp, x, y, s, rot, nib = .62) {
  p.at(x, y, s, rot, () => {
    if (sp.k !== 'ant') { p.rub = true; KIT[sp.k](p, sp); p.rub = false; }
    KIT[sp.k](p, sp);
    if (sp.k === 'bee' || sp.k === 'wasp') for (const d of [-1, 1]) { const w = smooth([[.08 * d, .3], [.2 * d, .16], [.26 * d, -.22], [.17 * d, -.52], [.1 * d, -.36], [.06 * d, 0]]); p.wash(w, sp.wing || sp.wingc || '#cfd0c8', .5); p.line(w, 1); p.line(seg([.08 * d, .26], [.15 * d, -.05], [.17 * d, -.44]), .7); }   // wings folded back for sleep
  }, nib);
}
const cast = (name) => CAST.find((s) => s.name === name);
/** A pale larva along a line, in fat rings. fat = half its width. */
function larva(p, pts, fat, c, head = '#9a5a2e', legsN = 3) {
  const N = 11, P = (t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, f | 0), u = f - i, a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)]; return [0, 1].map((n) => .5 * (2 * b[n] + (d[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * u * u + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * u ** 3)); };
  for (let k = 0; k < legsN; k++) { const [x, y] = P(.72 + k * .09), [cx, cy] = P(.5), d = Math.hypot(cx - x, cy - y) || 1; p.line(seg([x, y], [x + (cx - x) / d * fat * 1.5, y + (cy - y) / d * fat * 1.5 - .02]), 1.4, '#7a4a28'); }
  for (let k = 0; k < N; k++) { const t = k / (N - 1) * .9, [x, y] = P(t), r = fat * (.72 + .42 * Math.sin(Math.PI * Math.min(1, t * .9 + .14))); p.solid(ell(x, y, r, r), c, .85); p.light(ell(x - r * .25, y + r * .38, r * .42, r * .2), .5); }
  const [x, y] = P(1); p.solid(ell(x, y, fat * .7, fat * .64), head, 1.1); return P;
}
/** A moth or butterfly pupa, head to the +x end, length 1 about 0. */
function pupa(p, x, y, s, rot, c = '#7c4326') {
  p.at(x, y, s, rot, () => {
    const o = smooth([[-.52, 0], [-.4, .07], [-.2, .15], [.08, .2], [.34, .18], [.48, .08], [.5, 0], [.48, -.08], [.34, -.17], [.08, -.2], [-.2, -.15], [-.4, -.07]]); p.solid(o, c, 1.5);
    p.clip(o, () => {
      for (let k = 0; k < 6; k++) { const q = -.43 + k * .073; p.wash(ell(q, -.05, .02, .2), mix(c, '#2a130c', .5), .7); p.line(seg([q, .22], [q + .025, 0], [q, -.22]), 1.1); }
      const w = smooth([[.4, .02], [.2, .06], [-.02, -.02], [-.1, -.16], [.1, -.26], [.42, -.2]]); p.wash(w, mix(c, '#e0a060', .25), .6); p.line(w, 1); for (let k = 0; k < 4; k++) p.line(seg([.34, -.02 - k * .03], [.12, -.04 - k * .035], [-.04, -.1 - k * .02]), .6);
      p.line(seg([.46, .04], [.3, .09], [.06, .08]), 1); p.wash(ell(.41, .06, .02, .025), '#1d1210');
    });
    p.light(ell(.14, .13, .2, .025, -.05), .5); p.line(seg([-.52, 0], [-.6, .01]), 2);
  }, .8);
}
/** A nymph seen from above. slim: damselfly. */
function nymph(p, slim) {
  const c = slim ? '#a08a54' : '#8b7446', l = slim ? 1.15 : 1;
  for (const s of [-1, 1]) [[.3, .3, .5], [.16, .38, .1], [.02, .36, -.34]].forEach(([y, x, e]) => { p.line(seg([.06 * s, y], [x * .72 * l * s, y + (e > 0 ? .13 : .02)], [x * l * s, e * .8]), 2.4, '#4a3a22'); p.line(seg([x * l * s, e * .8], [(x + .07) * l * s, e * 1.02]), 1.4, '#4a3a22'); });
  if (slim) for (const [a, m] of [[-.36, 1], [.36, 1], [0, 1.1]]) p.at(0, -.52, .36 * m, a - Math.PI / 2, () => { const o = smooth([[0, 0], [.3, .15], [.7, .15], [1, 0], [.7, -.13], [.3, -.12]]); p.solid(o, '#b9a566', 1.1); p.clip(o, () => { p.line(seg([0, 0], [1, 0]), 1.2); for (let k = 1; k < 7; k++) for (const s of [-1, 1]) p.line(seg([k * .13, 0], [k * .13 + .08, .15 * s]), .6); }); });
  const ab = slim ? smooth([[0, .12], [.07, .06], [.06, -.25], [.045, -.54], [0, -.57], [-.045, -.54], [-.06, -.25], [-.07, .06]]) : smooth([[0, .1], [.13, .06], [.21, -.16], [.17, -.42], [.06, -.57], [0, -.6], [-.06, -.57], [-.17, -.42], [-.21, -.16], [-.13, .06]]);
  p.solid(ab, c, 1.4); p.clip(ab, () => { for (let k = 0; k < 8; k++) { const y = .02 - k * .075; p.wash(ell(0, y, .05, .02), '#5d4a28', .8); p.line(seg([-.25, y - .03], [0, y - .045], [.25, y - .03]), 1); } });
  for (const s of [-1, 1]) for (const d of [0, 1]) { const w = smooth([[.03 * s, .2 - d * .03], [.12 * s, .16 - d * .03], [.12 * s, -.14 - d * .06], [.05 * s, -.2 - d * .04], [.02 * s, 0]]); p.solid(w, mix(c, '#4a3620', .4 - d * .2), 1); }   // the wing pads
  const th = smooth([[0, .4], [.1, .38], [.13, .24], [.1, .1], [-.1, .1], [-.13, .24], [-.1, .38]]); p.solid(th, c, 1.3); p.line(seg([0, .38], [0, .12]), .8);
  const h = slim ? ell(0, .47, .13, .07) : smooth([[0, .56], [.1, .55], [.14, .46], [.09, .38], [-.09, .38], [-.14, .46], [-.1, .55]]); p.solid(h, mix(c, '#ffffff', .08), 1.3);
  for (const s of [-1, 1]) { p.solid(ell(.12 * s, .49, .045, .05), '#4a3424', 1); p.light(ell(.11 * s, .51, .013, .013), .8); p.line(seg([.05 * s, .55], [.09 * s, .68]), 1.1); }
}

/** A stink bug from above, larger and plainer than KIT draws it: broad shoulders, a shield, six legs, banded feelers. */
function shieldbug(p, sp) {
  const c = '#a48a68', leg = '#c3a67c', band = (pts, w, col, spots) => { p.line(seg(...pts), w + 1.6, '#1d1410'); p.line(seg(...pts), w, col); for (const [a, b] of spots) p.line(seg(a, b), w, '#2c201a'); };
  for (const s of [-1, 1]) {
    for (const [a, b, e] of [[[.24, .22], [.46, .34], [.52, .56]], [[.3, .02], [.55, -.02], [.66, -.2]], [[.24, -.18], [.46, -.36], [.48, -.62]]].map((l) => l.map(([x, y]) => [x * s, y]))) { band([a, b], 3.4, leg, []); band([b, e], 2.5, leg, [[[b[0] + (e[0] - b[0]) * .35, b[1] + (e[1] - b[1]) * .35], [b[0] + (e[0] - b[0]) * .55, b[1] + (e[1] - b[1]) * .55]], [[b[0] + (e[0] - b[0]) * .85, b[1] + (e[1] - b[1]) * .85], e]]); }
    const f = [[.05, .5], [.15, .62], [.2, .76], [.3, .87], [.42, .93]].map(([x, y]) => [x * s, y]); for (let k = 0; k < 4; k++) { p.line(seg(f[k], f[k + 1]), 4, '#1d1410'); p.line(seg(f[k], f[k + 1]), 2.5, k % 2 ? '#f4e9d0' : '#5a4030'); }   // brown and white by turns: this species' mark
  }
  const ab = smooth([[0, .2], [.32, .16], [.385, -.06], [.33, -.3], [.19, -.48], [0, -.55], [-.19, -.48], [-.33, -.3], [-.385, -.06], [-.32, .16]]); p.solid(ab, '#efe4cc', 1.5);
  p.clip(ab, () => { for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const a = .16 - k * .44; p.solid(ell(Math.cos(a) * .375 * s, -.07 + Math.sin(a) * .47, .05, .038, a * s), '#2c201a', 0); } });   // the checkered rim
  const w = smooth([[0, .22], [.27, .18], [.315, -.06], [.24, -.3], [.1, -.47], [0, -.5], [-.1, -.47], [-.24, -.3], [-.315, -.06], [-.27, .18]]); p.solid(w, c, 1.2);
  const fleck = (o, n) => p.clip(o, () => { for (let k = 0; k < n; k++) p.wash(ell(p.j(.36), p.j(.5), .009, .008), k % 3 ? '#4f3a2a' : '#e6d6b4', .9); });
  p.clip(w, () => { p.wash(smooth([[-.2, -.27], [0, -.2], [.2, -.27], [.2, -.6], [-.2, -.6]]), '#7a6450', .7); for (let k = 0; k < 6; k++) p.line(seg([-.1 + k * .04, -.26], [-.08 + k * .032, -.5]), .7, '#2c201a', .7); p.line(seg([.27, .14], [.12, -.12], [-.02, -.24]), .9); p.line(seg([-.27, .14], [-.12, -.12], [.02, -.24]), .9); }); fleck(w, 90);
  const t = smooth([[-.19, .2], [0, .23], [.19, .2], [.1, -.02], [.03, -.17], [-.03, -.17], [-.1, -.02]]); p.solid(t, mix(c, '#d8c09a', .3), 1.4); fleck(t, 60);
  const pr = smooth([[-.1, .42], [.1, .42], [.27, .36], [.41, .25], [.36, .17], [.18, .165], [0, .17], [-.18, .165], [-.36, .17], [-.41, .25], [-.27, .36]]); p.solid(pr, c, 1.6); fleck(pr, 70);
  const h = smooth([[-.06, .57], [.06, .57], [.1, .5], [.1, .41], [-.1, .41], [-.1, .5]]); p.solid(h, mix(c, '#5a4030', .2), 1.4); for (const s of [-1, 1]) p.solid(ell(.105 * s, .47, .03, .034), '#3a1c18', 1);
  p.light(ell(-.17, .3, .08, .022, .3), .4); p.light(ell(-.2, .02, .03, .1, -.1), .3);
}

const HIDES = {
  // a silk cocoon bound along a twig: cecropia
  cocoon(p) {
    twig(p); bud(p, -.42, -.12, 1.2); bud(p, .43, .27, 1.25); bud(p, .465, .305, .75, .075);
    p.at(.0, -.035, .78, .42, () => {
      const o = smooth([[-.52, .05], [-.4, .13], [-.12, .235], [.14, .22], [.36, .12], [.54, .04], [.36, -.06], [.12, -.2], [-.14, -.225], [-.36, -.11]]); p.solid(o, '#a9794c', 1.6);
      p.clip(o, () => { p.wash(smooth([[-.6, -.04], [0, -.08], [.6, 0], [.6, -.3], [-.6, -.3]]), '#6a4427', .7); for (let k = 0; k < 17; k++) { const q = -.2 + k * .026; p.line(seg([-.55, .03 + q * .12], [-.15 + p.j(.05), q * 1.04], [.16 + p.j(.05), q], [.55, .03 + q * .1]), .75, k % 3 ? '#5a3820' : '#e8cfa0', .75); } for (let k = 0; k < 9; k++) { const x = -.36 + k * .08; p.line(seg([x, .24], [x + .05 + p.j(.05), .02], [x + p.j(.05), -.24]), .5, '#f0dcb4', .55); } });
      for (const x of [-.47, -.43, -.39, .37, .41, .45, .49]) p.line(seg([x, .085], [x + .02, .03], [x + .005, -.035]), 1.2, '#f0dcb4', .95);
      p.light(smooth([[-.3, .1], [-.05, .175], [.2, .15], [-.05, .145]]), .5);
    });
    snow(p, [[-.5, -.195], [-.42, -.15], [-.34, -.1]], .035); snow(p, [[-.2, .055], [-.1, .11], [.02, .15], [.13, .165]], .06);
  },
  // an oval cocoon wrapped in the leaf it fell with: luna, polyphemus
  leafcocoon(p) {
    litter(p, () => p.at(0, -.09, .72, .22, () => {
      const o = smooth([[-.44, 0], [-.34, .19], [-.04, .27], [.28, .22], [.45, .03], [.36, -.17], [.06, -.26], [-.28, -.2]]); p.shade(0, -.12, .62, .6); p.solid(o, '#d9c39a', 1.6);
      p.clip(o, () => { for (let k = 0; k < 16; k++) p.line(seg([-.5, p.j(.2)], [p.j(.2), p.j(.27)], [.5, p.j(.2)]), .6, k % 2 ? '#8a6a40' : '#fff4d8', .6); });
      const a = smooth([[-.52, .02], [-.38, .24], [-.04, .32], [.24, .28], [.12, .12], [-.06, .03], [-.12, -.12], [-.02, -.28], [-.3, -.25], [-.46, -.14]]); p.solid(a, '#a9693a', 1.5);   // the leaf, wrapped round
      p.clip(a, () => { p.wash(smooth([[-.6, 0], [0, 0], [.1, -.4], [-.6, -.4]]), '#6b3d22', .6); p.line(seg([-.52, .02], [-.3, .04], [-.05, .02]), 1.7, '#4a2d1c'); for (let k = 0; k < 6; k++) { p.line(seg([-.42 + k * .07, .03], [-.33 + k * .08, .16], [-.22 + k * .1, .33]), .8, '#4a2d1c', .85); p.line(seg([-.42 + k * .07, .03], [-.36 + k * .06, -.12], [-.28 + k * .06, -.28]), .8, '#4a2d1c', .85); } });
      const b = smooth([[.3, .23], [.52, .1], [.5, -.06], [.36, -.2], [.4, -.02]]); p.solid(b, '#8f5630', 1.3); p.line(seg([-.52, .02], [-.62, .08], [-.68, .06]), 2.4, '#5a3a24');
      p.light(ell(.2, .12, .1, .03, -.4), .6);
    }), 0);
    deadleaf(p, .46, -.32, .4, 2.82, 'oak', '#b5713d'); deadleaf(p, -.45, -.3, .32, -.05, 'beech', '#c9995a');
  },
  // a pupa in a loose wrap of its own hairs, under the leaves: tussock and tiger moths
  feltcocoon(p) {
    litter(p, () => p.at(0, -.08, .74, -.18, () => {
      p.shade(0, -.12, .62, .6); const o = smooth([[-.42, 0], [-.3, .17], [0, .24], [.3, .18], [.43, .01], [.3, -.17], [0, -.22], [-.3, -.17]]); p.solid(o, '#b4a48c', .8);
      const w = smooth([[-.2, .03], [-.08, .12], [.12, .125], [.27, .05], [.24, -.08], [.05, -.13], [-.14, -.09]]); p.clip(w, () => { p.wash(w, '#5a3c2c'); pupa(p, .02, 0, .56, .08, '#8a4a28'); }); p.line(w, .7, '#1d1a1e', .6);   // a thin place that shows the pupa
      for (let k = 0; k < 6; k++) p.hairs(-.3 + k * .12, 0, .11, .2, 44, k % 2 ? '#7a6a58' : '#efe4cc', .1); p.hairs(0, 0, .38, .2, 90, '#5a4c42', .09);
    }), 0);
    deadleaf(p, .47, -.32, .38, 2.8, 'oak', '#b5713d'); deadleaf(p, -.46, .04, .28, -.5, 'beech', '#c9995a');
  },
  // a chrysalis in a silk sling: swallowtails, whites
  girdle(p) {
    const st = [[.1, -.51], [.09, -.2], [.1, .13], [.07, .37]], o = limb(st, .05, .03); for (const [a, b] of [[-.2, .43], [-.09, .465], [.04, .475], [.17, .46], [.28, .42]]) { p.line(seg([.07, .35], [.07 + (a - .07) * .55, .4], [a, b - .02]), 1.3, '#8a6a3c'); for (let k = 0; k < 4; k++) p.line(seg([a, b - .02], [a + (k - 1.5) * .022, b + .0]), .8, '#8a6a3c'); }
    p.solid(o, '#b08d55', 1.2); p.clip(o, () => { for (const d of [-.012, 0, .012]) p.line(seg(...st.map(([x, y]) => [x + d, y])), .6, '#4a3620', .7); });
    const side = limb([[.1, -.1], [.22, .06], [.36, .12]], .026, .012); p.solid(side, '#b08d55', 1); for (const a of [-.4, 0, .4]) p.line(seg([.36, .12], [.44, .14 + a * .1]), .9, '#8a6a3c');
    p.at(-.075, -.09, .86, Math.PI / 2 + .3, () => {
      const c = '#9a7a50', b = smooth([[-.46, -.05], [-.4, .04], [-.22, .12], [-.02, .125], [.1, .16], [.2, .12], [.36, .13], [.47, .12], [.42, .03], [.43, -.06], [.3, -.12], [.1, -.17], [-.14, -.15], [-.34, -.1]]); p.solid(b, c, 1.7);
      p.clip(b, () => { p.wash(smooth([[-.5, 0], [0, -.03], [.5, 0], [.5, -.3], [-.5, -.3]]), '#5c4228', .6); for (let k = 0; k < 6; k++) { const x = -.38 + k * .07; p.line(seg([x, .16], [x + .02, 0], [x, -.17]), 1); p.wash(ell(x + .03, .07, .013, .011), '#2f2018', 1); } const w = smooth([[.32, -.0], [.12, .04], [-.06, -.03], [-.1, -.13], [.08, -.2], [.32, -.14]]); p.wash(w, '#b8955f', .7); p.line(w, 1.1); for (let k = 0; k < 4; k++) p.line(seg([.27, -.03 - k * .025], [.1, -.02 - k * .035], [-.05, -.08 - k * .02]), .6); p.line(seg([.4, .02], [.2, .07], [.02, .08]), .9); });
      p.light(ell(.02, .1, .14, .014, .04), .55);
    });
    for (const d of [0, .006]) p.line(seg([.09, .15 + d], [-.05, .135 + d], [-.235, .055 + d], [-.27, .025]), 1.5, '#fbf3df', 1); p.line(seg([.09, .142], [-.05, .127], [-.24, .045]), .7);   // the sling
    const pad = ell(.085, -.46, .045, .03); p.solid(pad, '#efe6d2', .9); p.hairs(.085, -.46, .04, .025, 14, '#cbbd9e', .03);
    snow(p, [[-.23, .43], [-.1, .465], [.04, .475], [.18, .465], [.31, .42]], .05); snow(p, [[.2, .06], [.28, .1], [.36, .125]], .025);
  },
  // a bare pupa in a room underground: imperial and rosy maple moths
  pupa(p) { soil(p); hollow(p, 0, -.13, .33, .175, .1); p.shade(0, -.23, .28, .5); pupa(p, 0, -.14, .54, .12); },
  // a small round chrysalis under fallen leaves: azures, elfins, small moths
  litter(p) {
    litter(p, () => { p.shade(.02, -.13, .34, .6); for (let k = 0; k < 7; k++) p.line(seg([-.2 + p.j(.04), -.14 + p.j(.1)], [0, -.09 + p.j(.05)], [.22 + p.j(.04), -.05 + p.j(.1)]), .6, '#efe4cc', .8);
      p.at(.0, -.09, .5, .25, () => { const c = '#8d5a35', o = smooth([[-.42, -.02], [-.32, .15], [-.1, .23], [.12, .17], [.3, .19], [.45, .06], [.42, -.1], [.2, -.17], [-.14, -.18], [-.35, -.13]]); p.solid(o, c, 1.7); p.clip(o, () => { for (let k = 0; k < 5; k++) p.line(seg([-.33 + k * .075, .24], [-.28 + k * .075, 0], [-.32 + k * .075, -.2]), 1); for (let k = 0; k < 26; k++) p.wash(ell(-.4 + p.r() * .8, p.j(.18), .014, .011), '#3a2016', .9); const w = smooth([[.33, .02], [.1, .05], [-.05, -.06], [0, -.25], [.4, -.2]]); p.wash(w, '#b07c4c', .6); p.line(w, 1.1); }); p.light(ell(-.08, .16, .12, .025, .1), .5); }); });
  },
  // a pupa in a chamber chewed in soft wood: foresters
  woodpupa(p) { splitlog(p, () => { p.shade(-.02, -.1, .28, .5); pupa(p, 0, -.01, .5, -.06, '#8a3f22'); }, [[-.32, .02], [-.24, .12], [0, .145], [.26, .13], [.36, .1], [.55, .13], [.55, .06], [.37, .02], [.3, -.1], [.04, -.15], [-.22, -.11]]); },
  // a varnished collar of eggs on a twig: tent moth
  eggband(p) {
    const t = twig(p, [[-.51, -.29], [-.26, -.12], [.04, .02], [.28, .16], [.46, .33]], .066, '#8a5644'); bud(p, -.36, -.14, 1.35, .085); bud(p, .36, .25, 1.45, .085); bud(p, .28, .12, -.7, .08); bud(p, .455, .325, .8, .1);
    p.at(-.04, -.015, .62, .47, () => {
      const o = smooth([[-.42, .06], [-.32, .15], [-.1, .2], [.16, .195], [.36, .13], [.43, .04], [.36, -.13], [.14, -.2], [-.14, -.2], [-.36, -.13]]); p.solid(o, '#4a3028', 1.7);
      p.clip(o, () => { for (let r = 0; r < 9; r++) for (let k = 0; k < 17; k++) { const x = -.42 + k * .054 + (r % 2) * .027, y = -.2 + r * .049; p.wash(ell(x, y, .024, .022), (r + k) % 3 ? '#7a5140' : '#96684e', 1); p.line(ell(x, y, .024, .022), .55); } p.shade(0, -.2, .3, .5); });
      p.light(smooth([[-.28, .1], [0, .15], [.24, .115], [0, .125]]), .75); p.line(o, 1.3);
    });
    snow(p, [[-.49, -.24], [-.42, -.185]], .03); snow(p, [[-.17, .035], [-.06, .095], [.06, .14]], .045);
  },
  // eggs on bark: a neat block for the wheel bug; for the others, flat eggs slipped into a crack
  eggs(p, sp) {
    trunk(p);
    if (sp && sp.name !== 'Wheel Bug') {
      const c = smooth([[-.03, .36], [.05, .24], [.1, .05], [.07, -.16], [.03, -.36], [-.06, -.24], [-.11, -.04], [-.09, .18]]); p.solid(c, '#3f3029', 1.4); p.clip(c, () => p.shade(-.03, .1, .3, .5));
      for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const y = .23 - k * .057 - (s > 0 ? .026 : 0), w = 1 - (k - 4) ** 2 * .022; p.at(.005 + s * .038 * w - (k > 5 ? .008 : 0), y, .115 * (.75 + w * .25), 1.57 - s * .5, () => { const e = smooth([[-.5, 0], [-.25, .23], [.2, .24], [.5, .02], [.22, -.2], [-.24, -.21]]); p.solid(e, k % 2 ? '#a3a092' : '#b5b1a0', 1.3); p.light(ell(-.04, .1, .2, .04), .7); }); }
      return;
    } p.shade(.02, -.07, .3, .5);
    for (let r = 6; r >= 0; r--) for (let k = 0; k < 7 - Math.abs(3 - r); k++) { const x = (k - (6 - Math.abs(3 - r)) / 2) * .072, y = (r - 3) * .062, e = smooth([[x - .03, y - .05], [x - .034, y + .02], [x, y + .038], [x + .034, y + .02], [x + .03, y - .05], [x, y - .06]]); p.solid(e, (r + k) % 2 ? '#8a6248' : '#7a5440', 1.05); const c = ell(x, y + .018, .025, .018); p.solid(c, '#e6d3ae', .85); p.wash(ell(x, y + .018, .01, .007), '#6a4a34', 1); }
  },
  // a felted pad on a trunk: spongy moth. The pad hides the eggs; only one torn corner lets a few show
  eggmass(p) {
    trunk(p); p.shade(.03, -.05, .36, .55); const o = smooth([[-.03, .27], [.09, .25], [.17, .13], [.185, -.05], [.13, -.21], [.02, -.27], [-.11, -.23], [-.19, -.08], [-.18, .1], [-.12, .22]]); p.solid(o, '#cfa467', .7);
    const t = smooth([[.05, -.25], [.09, -.15], [.18, -.13], [.2, -.2], [.12, -.28]]), felt = (n, c, l, a) => { for (let k = 0; k < n; k++) { const x = p.j(.19), y = p.j(.27), g = p.g; if (!g.isPointInPath(o, ...at(x, y)) || g.isPointInPath(t, ...at(x, y))) continue; p.line(seg([x, y], [x + p.j(.012), y - l * .5], [x + p.j(.025), y - l]), .55, c, a); } }, at = (x, y) => [(x + .55) * p.s, (.55 - y) * p.s];
    p.clip(o, () => { p.shade(.12, -.2, .3, .42, '#7a4d1e'); p.light(ell(-.06, .13, .08, .07), .2); });
    felt(p.ink ? 420 : 150, '#9a6f38', .035, .5); felt(p.ink ? 380 : 60, '#ecd3a0', .032, .7); for (let k = 0; k < 90; k++) { const a = k / 90 * 6.283, x = -.005 + Math.cos(a) * .185, y = Math.sin(a) * .262; if (x > .03 && y < -.12) continue; p.line(seg([x * .93, y * .94], [x * 1.05 + p.j(.012), y * 1.04 - .012]), .7, k % 3 ? '#b98a4c' : '#ecd3a0', .85); }   // matted hairs, all lying downward
    p.clip(o, () => { p.solid(t, '#5e4230', .7); p.clip(t, () => { for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { const x = .05 + k * .034 + (r % 2) * .017, y = -.155 - r * .03, e = ell(x, y, .0165, .0155); p.solid(e, '#c3a08c', .6); p.light(ell(x - .005, y + .005, .005, .004), .8); } }); });
    for (let k = 0; k < 16; k++) { const u = k / 15, x = .05 + u * .13, y = -.225 + Math.sin(u * 2.2) * .095; p.line(seg([x, y + .008], [x + .006 + p.j(.006), y - .014 - p.r() * .012]), .75, k % 2 ? '#ecd3a0' : '#9a6f38', .95); }   // the frayed lip of the tear
  },
  // dried foam on a stem: mantises
  eggcase(p, sp) {
    const st = [[-.12, -.51], [-.06, -.2], [-.02, .16], [.06, .51]], o = limb(st, .05, .032); p.solid(o, '#8a6a48', 1.2); p.clip(o, () => { for (const d of [-.01, .008]) p.line(seg(...st.map(([x, y]) => [x + d, y])), .6, '#1d1a1e', .5); }); for (const [x, y, s] of [[-.07, -.33, -1], [.03, .37, 1]]) { const b = limb([[x, y], [x + .13 * s, y + .12], [x + .2 * s, y + .15]], .024, .012); p.solid(b, '#8a6a48', 1); bud(p, x + .2 * s, y + .15, s > 0 ? .5 : 2.6, .05); }
    const slim = sp && sp.name === 'Carolina Mantis';
    p.at(slim ? -.005 : .02, slim ? -.02 : .0, slim ? .76 : .66, slim ? 1.42 : 1.46, () => {
      const b = slim ? smooth([[-.46, 0], [-.36, .1], [0, .15], [.36, .11], [.5, .02], [.36, -.1], [0, -.15], [-.36, -.1]]) : smooth([[-.36, .02], [-.32, .2], [-.12, .31], [.14, .3], [.34, .2], [.42, .02], [.34, -.22], [.12, -.33], [-.14, -.32], [-.32, -.2]]); const c = slim ? '#a5835c' : '#c39a62'; p.solid(b, c, 1.6);
      p.clip(b, () => { p.wash(smooth([[-.6, -.08], [0, -.12], [.6, -.06], [.6, -.5], [-.6, -.5]]), '#6f4a28', .6); for (let k = 0; k < 13; k++) { const x = -.42 + k * .07; p.line(seg([x - .03, .34], [x + .015, .14], [x + .03, 0], [x + .015, -.14], [x - .03, -.34]), 1, '#5a3a20', .85); p.line(seg([x + .02, .28], [x + .05, .1]), .7, '#f4dfb4', .8); }
        const r = smooth([[-.42, .035], [0, .06], [.46, .04], [.46, -.04], [0, -.06], [-.42, -.035]]); p.wash(r, slim ? '#ead9b8' : '#ddb983'); p.line(r, .9); for (let k = 0; k < 15; k++) p.line(seg([-.4 + k * .058, .05], [-.37 + k * .058, 0], [-.4 + k * .058, -.05]), .8); });  // the seam the young come out by
      p.line(b, 1.2);
    });
    if (slim) snow(p, [[-.05, .33], [.03, .37], [.09, .34]], .055); else snow(p, [[-.11, .23], [-.02, .275], [.08, .28], [.17, .24]], .075);
  },
  // a pod of eggs pushed into the soil: grasshoppers
  soileggs(p) {
    soil(p); p.wash(smooth([[-.07, .28], [.03, .28], [.03, .14], [.05, .04], [-.12, .04], [-.07, .14]]), '#3b2a22', .8);
    const o = smooth([[-.1, .13], [.04, .14], [.12, .02], [.17, -.16], [.13, -.33], [.02, -.4], [-.1, -.34], [-.15, -.14], [-.15, .02]]); p.solid(o, '#6b4a34', 1.4); p.clip(o, () => { p.shade(0, -.2, .3, .5); for (let k = 0; k < 22; k++) p.line(ell(-.03 + p.j(.1), .08 + p.j(.06), .018 + p.r() * .012, .015 + p.r() * .01), .7, '#e8d6b0', .9); });
    for (let r = 5; r >= 0; r--) for (const s of [-1, 0, 1]) { const x = .01 + s * .07 - (r - 2) ** 2 * .003 + (r === 5 && s ? -s * .015 : 0), y = -.01 - r * .062; p.at(x, y, .16, 1.0 - s * .3, () => { const e = smooth([[-.42, .0], [-.2, .17], [.16, .17], [.44, .02], [.2, -.13], [-.18, -.13]]); p.solid(e, s ? '#e3bd76' : '#d6a95e', 1.4); p.light(ell(0, .07, .18, .03), .7); }); }
  },
  // eggs in wet moss at the water's edge: autumn meadowhawk
  pondeggs(p) {
    soil(p, .2, '#6d5a48'); const w = smooth([[.08, .235], [.3, .225], [.5, .23], [.505, .1], [.5, -.05], [.38, -.05], [.26, .0], [.14, .07]]); p.solid(w, '#6f9da6', .8); snow(p, [[.24, .225], [.36, .225], [.5, .22]], .04); const ice = smooth([[.12, .235], [.3, .225], [.5, .23], [.5, .15], [.3, .145], [.14, .16]]); p.solid(ice, '#d3e4ec', .8); p.line(seg([.3, .225], [.34, .19], [.4, .15]), .8, '#4d7288');
    const m = smooth([[-.46, .16], [-.38, .24], [-.18, .28], [.02, .26], [.15, .17], [.24, .04], [.14, -.11], [-.1, -.16], [-.34, -.08]]); p.solid(m, '#66773f', .8);
    p.q = .4; const tuft = (x, y, h, c) => { const t = p.j(.03); p.line(seg([x, y], [x + t * .4, y + h * .6], [x + t, y + h]), 1, c); for (let n = 1; n < 7; n++) for (const d of [-1, 1]) p.line(seg([x + t * n / 7, y + h * n / 7], [x + t * n / 7 + .02 * d, y + h * n / 7 + .022]), .9, c); };
    p.clip(m, () => { p.shade(-.08, -.16, .34, .55, '#1f2612'); for (let k = 0; k < 60; k++) tuft(-.12 + p.j(.36), .06 + p.j(.24), .06, k % 3 ? '#8fa458' : '#4a5c2c'); }); for (let k = 0; k < 26; k++) { const x = -.44 + k * .024; tuft(x, .15 + .1 * Math.sin((k + 3) / 28 * Math.PI), .07 + p.r() * .05, k % 2 ? '#7d9348' : '#566a33'); }
    p.q = 1; p.shade(-.07, .03, .2, .5, '#1f2612'); for (const [x, y] of [[-.17, .09], [-.1, .115], [-.03, .1], [.045, .085], [-.2, .03], [-.13, .05], [-.06, .045], [.01, .03], [.07, .015], [-.15, -.02], [-.08, -.02], [-.01, -.035]]) { const e = ell(x + p.j(.008), y + p.j(.008), .034, .026, p.j(.9)); p.solid(e, '#ecd9a0', 1); p.light(ell(x - .01, y + .01, .011, .006), .9); p.wash(ell(x + .008, y - .006, .012, .008), '#c29a58', .9); }
  },
  // a small bristly caterpillar in the litter: fritillaries, crescents, skippers, satyrs
  caterpillar(p, sp) {
    const smoothOne = sp && /Sulphur|Skipper|Duskywing|Blue|Emperor|Pearly|Satyr|Nymph|Lace/.test(sp.name), c = !smoothOne ? '#4a3a34' : /Sulphur|Skipper|Blue|Duskywing/.test(sp.name) ? '#8a9a52' : '#a5854f';
    litter(p, () => { deadleaf(p, -.36, -.13, .74, .16, 'beech', '#d0a764'); const pts = [[-.2, -.125], [-.11, -.05], [0, -.06], [.1, -.01], [.21, .035]];
      p.shade(0, -.1, .26, .45); const q = []; for (let k = 0; k <= 11; k++) { const t = k / 11 * 4, i = Math.min(3, t | 0), u = t - i; q.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]); }
      q.forEach(([x, y], k) => { const r = .046 * (.72 + .4 * Math.sin(Math.PI * (k + 1.5) / 13)); if (k % 2) p.line(seg([x, y - r * .6], [x + .01, y - r * 1.45]), 1.5, '#3a2a22'); p.solid(ell(x, y, r * .95, r), c, 1); p.wash(ell(x, y + r * .4, r * .5, r * .22), smoothOne ? '#e8dfae' : '#c9793a', 1); if (!smoothOne) for (const a of [.5, 1.1, 1.7, 2.3]) p.line(seg([x, y + r * .5], [x + Math.cos(a) * r * 1.7, y + Math.sin(a) * r * 1.9]), .9, '#1d1a1e', .95); });
      const h = ell(.252, .05, .034, .036); p.solid(h, smoothOne ? mix(c, '#5a3a20', .55) : '#2a211f', 1.1); p.light(ell(.244, .064, .008, .007), .8); });
  },
  // the woolly bear, curled up tight
  woollybear(p, sp) {
    const leopard = sp && sp.name === 'Giant Leopard Moth';
    litter(p, () => { p.shade(0, -.1, .36, .6); const n = 15, A = (k) => 2.5 - k * .385, R = .148;
      for (let k = 0; k < n; k++) { const a = A(k), x = Math.cos(a) * R, y = -.07 + Math.sin(a) * R * .9, c = leopard ? '#29242a' : k < 4 || k > 10 ? '#29242a' : '#b8602a', e = ell(x, y, .072, .06, a); p.solid(e, c, .8); if (leopard && k % 2) p.line(seg([x + Math.cos(a) * -.06, y + Math.sin(a) * -.055], [x + Math.cos(a) * .066, y + Math.sin(a) * .06]), 3.2, '#c43a28'); }
      for (let k = 0; k < n; k++) { const a = A(k), x = Math.cos(a) * R, y = -.07 + Math.sin(a) * R * .9, c = leopard ? '#29242a' : k < 4 || k > 10 ? '#29242a' : '#b8602a'; p.hairs(x, y, .05, .045, 26, c, .055); p.hairs(x + Math.cos(a) * .04, y + Math.sin(a) * .035, .035, .03, leopard ? 14 : 20, mix(c, '#f0b070', leopard ? .1 : .35), .05); }
      const [hx, hy] = [Math.cos(A(14.6)) * R * .92, -.07 + Math.sin(A(14.6)) * R * .82]; p.solid(ell(hx, hy, .04, .036), '#1f1a1c', 1.1); p.light(ell(hx - .01, hy + .012, .01, .008), .8); });
  },
  // a leaf rolled into a tube and tied to the twig: viceroy, red-spotted purple
  rolledleaf(p) {
    twig(p, [[-.51, .15], [-.25, .22], [.05, .25], [.28, .32], [.46, .41]], .046, '#8a6a45'); bud(p, -.36, .21, 1.3, .08, '#b5803c'); bud(p, .34, .355, 1.3, .08, '#b5803c'); bud(p, .455, .405, .55, .09, '#b5803c');
    p.at(.0, .235, .7, -1.72, () => {
      const L = smooth([[.02, -.02], [.18, .02], [.3, .15], [.52, .19], [.78, .14], [.94, .03], [.9, -.08], [.7, -.17], [.44, -.18], [.24, -.1]]); p.solid(L, '#a8773f', 1.6);
      p.clip(L, () => { p.wash(smooth([[0, -.02], [.5, -.06], [1, -.04], [1, -.3], [0, -.3]]), '#5f3d22', .75); for (let k = 0; k < 8; k++) p.line(seg([.2 + k * .09, .2], [.25 + k * .09, .06], [.22 + k * .09, -.04]), .8, '#4a2d1c', .85); });
      const f = smooth([[.22, .06], [.36, .02], [.6, -.02], [.9, -.0], [.93, .03], [.78, .14], [.52, .19], [.32, .15]]); p.solid(f, '#c4924e', 1.4); p.clip(f, () => { p.line(seg([.24, .08], [.55, .09], [.92, .03]), 1.3, '#4a2d1c'); for (let k = 0; k < 7; k++) p.line(seg([.32 + k * .08, .085], [.36 + k * .08, .02]), .7, '#4a2d1c', .85); });   // the edge folded over
      const m = ell(.885, -.02, .062, .088, .12); p.solid(m, '#3f2a1e', 1.3); const h = ell(.885, -.02, .044, .056); p.solid(h, '#b58a5a', 1); for (const s of [-1, 1]) { p.line(seg([.89, -.02 + .03 * s], [.94, -.02 + .062 * s]), 2, '#5a3a24'); p.wash(ell(.9, -.02 + .02 * s, .009, .009), '#1d1210', 1.2); }   // it looks out
    });
    for (let k = 0; k < 6; k++) { const x = -.055 + k * .02; p.line(seg([x, .27 + k * .003], [x + .012, .225], [x - .004, .185 - (k % 2) * .03]), 1.3, '#fbf3df', 1); p.line(seg([x + .008, .27], [x + .018, .225], [x + .004, .18]), .5, '#6a5a48', .7); }
    snow(p, [[-.49, .175], [-.38, .205], [-.22, .24]], .045); snow(p, [[.08, .275], [.18, .305], [.29, .34]], .045);
  },
  // an adult butterfly, wings shut, behind loose bark
  bark(p, sp) {
    const cloak = sp && sp.name === 'Mourning Cloak';
    trunk(p, () => p.at(-.085, .07, .56, -.1, () => {
      const c = cloak ? '#3d2a28' : '#96704a', f = smooth([[.03, .06], [.2, .3], [.36, .47], [.47, .5], [.5, .42], [.43, .33], [.45, .22], [.53, .1], [.5, -.02], [.3, -.1]]), h = smooth([[.02, .06], [.22, .1], [.4, .06], [.52, -.06], [.5, -.17], [.56, -.27], [.47, -.34], [.44, -.45], [.35, -.46], [.31, -.6], [.23, -.6], [.21, -.47], [.12, -.4], [.05, -.2]]);
      p.shade(.3, -.05, .7, .5); for (const [o, i] of [[f, 0], [h, 1]]) { p.solid(o, c, 1.7); p.clip(o, () => {
        if (cloak) { p.line(o, 7.5, '#ead6a0'); for (let k = 0; k < 7; k++) p.wash(ell(i ? .44 - k * .032 : .41, i ? -.04 - k * .062 : .4 - k * .07, .011, .011), '#6f8fd0', 1); } else { p.wash(i ? smooth([[0, .1], [.3, .09], [.33, -.08], [.24, -.2], [.26, -.4], [0, -.4]]) : smooth([[0, .0], [.2, .34], [.32, .36], [.28, .2], [.36, .05], [.3, -.1]]), '#553828', .7); p.line(seg(...(i ? [[.32, .08], [.34, -.08], [.25, -.2], [.27, -.4]] : [[.3, .4], [.28, .2], [.37, .05]])), 1.1, '#2a1a14'); }
        for (let k = 0; k < 6; k++) p.line(seg([.05, .04], i ? [.18 + k * .028, -.02 - k * .045] : [.2 + k * .02, .22 - k * .035], i ? [.52 - k * .06, .02 - k * .12] : [.46 + k * .01, .5 - k * .1]), .8, '#1f1613', .65); for (let k = 0; k < 26; k++) { const x = .08 + p.r() * .44, y = i ? .06 - p.r() * .6 : p.r() * .5; p.line(seg([x, y], [x + .04, y + p.j(.012)]), .6, cloak ? '#7a5a50' : '#3a261c', .6); } }); p.line(o, 1.4); }
      if (!cloak) { p.line(seg([.33, -.1], [.27, -.12], [.26, -.18], [.31, -.215]), 5.5, '#2a1a14'); p.line(seg([.33, -.1], [.27, -.12], [.26, -.18], [.31, -.215]), 3.4, '#fffaf0'); }   // the comma
      const b = smooth([[0, .2], [.05, .14], [.05, .02], [.07, -.16], [.03, -.26], [-.02, -.18], [-.05, .02], [-.05, .13]]); p.solid(b, '#4f3a2f', 1.4); p.hairs(0, .06, .035, .1, 46, '#a08468', .05); p.solid(ell(-.005, .235, .052, .05), '#4f3a2f', 1.3); p.solid(ell(-.02, .245, .022, .026), '#1d1412', .8);
      p.line(seg([.0, .28], [-.02, .42], [.02, .56]), 1.6, '#e0cdb0'); p.line(seg([.02, .28], [.05, .42], [.11, .53]), 1.6, '#e0cdb0'); p.line(seg([.02, .54], [.024, .57]), 3.4, '#e0cdb0'); p.line(seg([.105, .52], [.115, .54]), 3.4, '#e0cdb0'); for (const y of [.12, .02]) p.line(seg([-.04, y], [-.13, y - .01], [-.17, y - .1]), 1.6, '#c8b090');
    }, .9));
  },
  // a queen wasp, bug or beetle, tucked behind bark
  crevice(p, sp = cast('Brown Marmorated Stink Bug')) { trunk(p, () => { p.shade(.06, -.06, .34, .5); if (sp.shield) p.at(.05, -.02, .47, .16, () => shieldbug(p, sp)); else beast(p, sp, .06, -.02, sp.k === 'bug' || sp.b === 'long' ? .4 : .39, .22); }); },
  // someone asleep in a small round room underground: bumble bee queens, tiger beetles
  burrow(p, sp = cast('Common Eastern Bumble Bee')) {
    soil(p); const t = limb([[.33, .28], [.31, .12], [.24, -.02], [.12, -.08]], .075, .1); p.solid(t, '#4d372c', 1); p.clip(t, () => { for (let k = 0; k < 20; k++) p.wash(ell(.3 + p.j(.06), .12 + p.j(.12), .018, .012, p.j(1)), '#93704f', .9); });   // the way in, filled behind her
    hollow(p, -.04, -.15, .25, .225); p.shade(-.04, -.28, .2, .5); beast(p, sp, -.04, -.155, sp.k === 'bee' ? .335 : .33, sp.k === 'bee' ? 1.25 : .9, .7);
  },
  // adults heaped together
  cluster(p, sp = cast('Asian Lady Beetle')) {
    litter(p, () => { const s = sp.b === 'dome' ? .155 : .2; p.shade(0, -.08, .42, .5); [[-.25, .02], [.24, .05], [-.1, .1], [.1, .12], [-.27, -.15], [.27, -.13], [-.13, -.03], [.03, .0], [.16, -.04], [-.16, -.2], [0, -.15], [.14, -.21], [-.02, -.28]].forEach(([x, y]) => beast(p, sp, x, y, s * (.93 + p.r() * .14), p.r() * 6.28, .5)); }, 0);
    deadleaf(p, -.46, -.3, .3, .0, 'beech', '#c9995a'); deadleaf(p, .46, -.33, .34, 2.9, 'oak', '#b5713d');
  },
  // the honey bees' winter ball, on the comb
  hive(p) {
    const o = smooth([[-.46, .5], [0, .53], [.46, .5], [.48, .1], [.4, -.28], [.2, -.47], [-.06, -.52], [-.3, -.44], [-.46, -.18], [-.5, .15]]); p.q = .5; p.solid(o, '#d9a647', 1.4);
    p.clip(o, () => { for (let r = 0; r < 19; r++) for (let k = 0; k < 15; k++) { const x = -.52 + k * .075 + (r % 2) * .0375, y = .52 - r * .065, h = new Path2D(); for (let n = 0; n < 6; n++) { const a = n * Math.PI / 3 + Math.PI / 6; h[n ? 'lineTo' : 'moveTo'](x + Math.cos(a) * .039, y + Math.sin(a) * .039); } h.closePath(); p.wash(h, y > .2 ? '#f0d08a' : '#8a5a24', y > .2 ? .7 : .55); p.line(h, .8, '#5f3c18', .9); } p.shade(0, -.04, .46, .7); });
    p.line(o, 1.1); p.q = 1;
    const sp = cast('Western Honey Bee'), rings = [[14, .27], [10, .175], [5, .085]]; for (const [n, r] of rings) for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r * 9 + p.j(.08); beast(p, sp, Math.cos(a) * r, -.03 + Math.sin(a) * r, .15, a + Math.PI / 2 + p.j(.3), .42); } beast(p, { ...sp, bands: ['#a8642a', '#8f5222', '#a8642a', '#8f5222', '#6a3a1a'] }, 0, -.03, .2, .5, .5);   // heads in; the queen, longer, in the middle
  },
  // dragonfly young under the ice
  nymph(p) { pond(p, () => { p.shade(0, -.17, .34, .5, '#1d2a2a'); p.at(0, -.12, .47, -.5, () => nymph(p, false), .72); }); },
  damsel(p) { pond(p, () => { p.shade(0, -.12, .32, .4, '#1d2a2a'); p.at(.06, -.05, .4, -.75, () => nymph(p, true), .72); }); },
  // a pale grub in its tunnel in dead wood
  wood(p) { splitlog(p, () => larva(p, [[-.22, -.045], [-.1, .0], [.04, .005], [.17, -.02], [.265, -.03]], .082, '#f0dfba', '#7a3a1c', 0), [[-.55, -.08], [-.36, -.07], [-.25, .06], [.0, .1], [.24, .08], [.38, -.0], [.36, -.1], [.2, -.15], [-.02, -.12], [-.24, -.16], [-.38, -.15], [-.55, -.16]]); },
  // adults at home in their tunnels: carpenter bees, ants, passalus beetles
  gallery(p, sp = cast('Eastern Carpenter Bee')) {
    const ant = sp.k === 'ant', big = sp.k === 'beetle';
    splitlog(p, () => { p.shade(0, 0, .5, .4); if (ant) for (let k = 0; k < 9; k++) beast(p, sp, -.4 + k * .1, k % 2 ? .055 : -.065, k === 4 ? .175 : .125, 1.57 + p.j(.7) + (k % 3 === 0 ? 3.1 : 0), .5); else for (const [x, y, r] of big ? [[-.24, .0, -1.5], [.2, -.01, 1.65]] : [[-.33, .0, -1.57], [-.02, -.005, -1.5], [.29, .01, -1.62]]) beast(p, sp, x, y, big ? .25 : .225, r, .55); }, [[-.55, .12], [-.3, .145], [0, .15], [.3, .145], [.45, .1], [.5, 0], [.44, -.11], [.28, -.15], [0, -.155], [-.3, -.15], [-.55, -.13]]);
  },
  // the winter ant's nest: a shaft with rooms, and someone always up
  antnest(p, sp = cast('Winter Ant')) {
    soil(p); const t = limb([[.02, .34], [.0, .1], [.03, -.1], [-.02, -.3]], .055, .05); p.solid(t, '#4d372c', 1); const R = [[-.19, .05, .17, .08], [.22, -.09, .19, .085], [-.16, -.28, .2, .09]]; for (const [x, y, a, b] of R) hollow(p, x, y, a, b, 0, '#6b4f3d'); p.wash(limb([[-.05, .04], [.02, .02]], .05, .05), '#4d372c', 1); p.wash(limb([[.03, -.08], [.09, -.09]], .05, .05), '#4d372c', 1);
    for (const [x, y, r] of [[-.27, .05, 1.5], [-.12, .045, 1.7], [.14, -.09, -1.5], [.3, -.1, -1.7], [-.28, -.28, 1.7], [-.15, -.27, -1.4], [-.02, -.28, 1.4]]) beast(p, { ...sp, f: '#cf8a4e' }, x, y, .108, r, .5); beast(p, { ...sp, f: '#cf8a4e' }, .15, .345, .125, -1.2, .5);
  },
  // a cicada nymph on a tree root
  root(p) {
    soil(p); const r = [[-.5, .02], [-.3, -.02], [0, .04], [.28, -.04], [.5, -.02]], o = limb(r, .1, .06); p.solid(o, '#a97f56', 1.3); grain(p, o, r, .1, 5); for (const q of [[[-.36, -.03], [-.4, -.16], [-.36, -.3]], [[.36, -.05], [.42, -.17], [.39, -.31]]]) p.solid(limb(q, .034, .01), '#a97f56', 1);
    hollow(p, .0, -.19, .3, .185, 0); p.solid(limb([[-.31, -.02], [-.15, .02], [0, .04], [.16, 0], [.3, -.04]], .09, .072), '#a97f56', 1.2);
    p.at(-.02, -.17, .5, .5, () => {
      const c = '#b57a45'; for (const [x, a] of [[.02, -.42], [-.1, -.44]]) p.line(seg([x + .08, -.12], [x + .13, -.28], [x + .02, a]), 2.6, '#6f4524');
      const ab = smooth([[.08, .19], [-.16, .22], [-.4, .13], [-.54, -.04], [-.42, -.16], [-.16, -.2], [.08, -.15]]); p.solid(ab, c, 1.7); p.clip(ab, () => { for (let k = 0; k < 7; k++) p.line(seg([-.46 + k * .075, .26], [-.42 + k * .075, 0], [-.45 + k * .075, -.24]), 1.1); p.wash(ell(-.2, -.15, .34, .07), '#6f4524', .6); });
      const th = smooth([[.02, .2], [.16, .24], [.3, .17], [.32, -.04], [.24, -.16], [.04, -.16]]); p.solid(th, mix(c, '#7a4a24', .2), 1.6); const w = smooth([[.12, .16], [.0, .15], [-.16, .02], [-.14, -.08], [.04, -.04], [.13, .04]]); p.solid(w, '#8f5a30', 1.3);   // a wing bud
      const h = smooth([[.28, .16], [.4, .15], [.47, .03], [.42, -.09], [.3, -.1]]); p.solid(h, c, 1.6); p.solid(ell(.41, .08, .042, .046), '#2a1a16', 1); p.light(ell(.4, .1, .013, .013), .85); p.line(seg([.46, .06], [.56, .12]), 1.1);
      const a = smooth([[.26, -.06], [.36, -.2], [.5, -.18], [.54, -.08], [.44, -.08], [.36, -.08]]); p.solid(a, '#9a6030', 1.5); const g = smooth([[.5, -.18], [.6, -.02], [.62, .16], [.54, .06], [.46, -.08]]); p.solid(g, '#9a6030', 1.5); for (const y of [-.02, .05]) p.line(seg([.5, y], [.45, y + .045]), 1.8, '#5a3418');   // the digging arm
      p.light(ell(-.14, .15, .16, .02, .15), .5);
    }, .85);
  },
  // a grub at the milkweed roots
  rootgrub(p) {
    soil(p); const r = [[.04, .36], [.02, .16], [-.04, -.06], [.02, -.3], [-.03, -.5]], o = limb(r, .1, .045); p.solid(o, '#c9ab7c', 1.3); p.clip(o, () => { for (const d of [-.02, 0, .02]) p.line(seg(...r.map(([x, y]) => [x + d, y])), .6, '#5a4228', .6); }); for (const q of [[[.0, .08], [.18, .03], [.36, .05]], [[-.02, -.02], [-.2, -.06], [-.36, -.02]], [[0, -.2], [-.16, -.3], [-.28, -.32]]]) p.solid(limb(q, .04, .012), '#c9ab7c', 1);
    hollow(p, .17, -.17, .17, .15); larva(p, [[.09, -.1], [.075, -.2], [.16, -.255], [.25, -.2], [.245, -.1]], .043, '#f0dfba', '#8a4a26', 0);
  },
  // a white C-shaped grub under the lawn: Japanese and June beetles
  grub(p) { soil(p); hollow(p, 0, -.14, .27, .225); p.shade(0, -.26, .24, .5); larva(p, [[.1, -.27], [-.02, -.29], [-.13, -.22], [-.15, -.1], [-.06, -.005], [.06, .0], [.135, -.06]], .072, '#f0e4c8', '#b06a30'); },
  // a dark velvety larva in the soil: soldier beetles
  softgrub(p) {
    soil(p); hollow(p, 0, -.15, .36, .15, .06); const q = Array.from({ length: 12 }, (_, k) => [-.26 + k * .044, -.165 + Math.sin(k * .55) * .028]);
    q.forEach(([x, y], k) => { const r = .05 * (.75 + .35 * Math.sin(Math.PI * (k + 1.4) / 13)); if (k > 7 && k < 11) for (const s of [-1, 1]) p.line(seg([x, y], [x + .035, y + s * .075], [x + .06, y + s * .095]), 1.5, '#c99a62'); p.solid(ell(x, y, r * .82, r), '#6a4a48', 1); p.hairs(x, y, r * .7, r * .8, 14, '#a9807a', .018); p.wash(ell(x, y + r * .45, .01, .008), '#2a1a1c', 1); }); const h = ell(.262, -.17, .034, .038); p.solid(h, '#2f2422', 1.1); for (const s of [-1, 1]) p.line(seg([.29, -.17 + s * .012], [.325, -.17 + s * .02]), 1.2);
  },
  // a firefly larva, lit at the tail
  glow(p) {
    soil(p); hollow(p, 0, -.15, .37, .17, .06, '#3f3029'); if (p.ink) { p.shade(-.24, -.15, .26, .75, '#c8dc50'); }
    for (let k = 0; k < 11; k++) { const t = k / 10, x = -.25 + t * .47, y = -.17 + Math.sin(t * 5) * .025, w = .07 * (.62 + .5 * Math.sin(Math.PI * (t * .85 + .1))); if (k > 6 && k < 10) for (const s of [-1, 1]) p.line(seg([x, y], [x + .02, y + s * .085], [x + .055, y + s * .105]), 1.5, '#b98d64'); const o = smooth([[x - .028, y - w * .85], [x - .034, y], [x - .028, y + w * .85], [x + .024, y + w], [x + .03, y], [x + .024, y - w]]); p.solid(o, k < 2 ? '#dbe66a' : '#5a4038', 1.1); if (k > 1) { p.line(seg([x - .03, y], [x + .03, y]), .8, '#d59a86', .9); for (const s of [-1, 1]) p.wash(ell(x, y + s * w * .78, .02, .01), '#d08a78', .9); } }
    p.solid(ell(.262, -.185, .036, .03), '#3a2a26', 1.1); for (const s of [-1, 1]) p.line(seg([.29, -.185 + s * .012], [.33, -.185 + s * .034]), 1.1, '#e0c09a');
    if (p.ink) p.light(ell(-.265, -.17, .02, .03), .7);
  },
  // a brood cell underground: solitary bees and digging wasps
  cell(p, sp) {
    soil(p); p.solid(limb([[-.27, .29], [-.3, .12], [-.27, -.04], [-.2, -.1]], .055, .055), '#4d372c', 1); hollow(p, .03, -.16, .3, .19, -.12);
    const film = sp && sp.name === 'Cellophane Bee', o = smooth([[-.21, -.13], [-.12, -.03], [.06, -.0], [.24, -.08], [.28, -.19], [.2, -.29], [.02, -.32], [-.15, -.25]]); p.solid(o, film ? '#d9d3b4' : '#b57c48', 1.4);
    if (film) { beast(p, sp, .035, -.165, .27, 1.35, .55); p.light(o, .22); p.light(smooth([[-.13, -.06], [.05, -.025], [.2, -.085], [.05, -.045]]), .8); p.line(o, 1); return; }   // a grown bee, in a wrapper as clear as cellophane
    p.clip(o, () => { for (let k = 0; k < 12; k++) p.line(seg([-.22, -.16 + p.j(.09)], [.03, -.16 + p.j(.15)], [.28, -.17 + p.j(.09)]), .6, k % 2 ? '#6a4020' : '#edc68c', .7); });
    const w = smooth([[-.14, -.13], [-.04, -.065], [.12, -.06], [.21, -.14], [.15, -.24], [0, -.265], [-.11, -.21]]); p.solid(w, '#54392a', 1.1); p.clip(w, () => larva(p, [[-.09, -.18], [-.02, -.145], [.06, -.155], [.13, -.15], [.165, -.17]], .055, '#f2e6c8', '#d9bd8a', 0)); p.line(w, 1);   // the cocoon cut open
  },
  // one adult under the leaves
  leafbed(p, sp = cast('Green Stink Bug')) { litter(p, () => { p.shade(0, -.1, .36, .5); beast(p, sp, -.01, -.1, sp.thin ? .36 : .32, -.6, .66); }); },
  // a caterpillar flat along a twig, passing for bark: pale beauty
  twigcaterpillar(p) {
    twig(p, [[-.51, -.28], [-.26, -.14], [.04, -.02], [.28, .11], [.46, .27]], .1, '#6d5a4c'); bud(p, .36, .23, 1.45, .08); bud(p, .45, .26, .75, .1); bud(p, -.4, -.25, -.8, .08);
    const q = [[-.34, -.105], [-.2, -.035], [-.04, .035], [.12, .1], [.26, .18]], o = limb(q, .066, .078); for (let k = 0; k < 9; k++) p.line(seg([-.32 + k * .07, -.13 + k * .033], [-.325 + k * .07 + p.j(.015), -.155 + k * .032]), .9, '#d8ccba');   // a fringe that hides its shadow
    for (const [x, y] of [[-.31, -.11], [-.25, -.08], [.17, .1], [.2, .115], [.23, .13]]) p.solid(ell(x + .012, y - .028, .012, .024, .4), '#8d7c6c', .9);
    p.solid(o, '#b3a28e', 1.5); p.clip(o, () => { for (let k = 0; k < 12; k++) { const x = -.32 + k * .05, y = -.095 + k * .0235; p.line(seg([x - .022, y + .05], [x + .004, y], [x + .02, y - .05]), .8, '#4a3c34', .75); p.wash(ell(x + .02, y + .016, .017, .01, .45), k % 3 ? '#86735f' : '#5c4a3e', .9); p.wash(ell(x + .028, y - .016, .01, .006, .45), '#e2d6c0', 1); } p.shade(0, -.02, .3, .15); });
    p.solid(ell(.268, .186, .04, .043), '#9a8672', 1.3); p.line(seg([.25, .22], [.275, .19], [.27, .15]), .7); for (const [x, y] of [[.285, .2], [.292, .186]]) p.wash(ell(x, y, .007, .007), '#1d1412', 1.2);
    snow(p, [[-.49, -.215], [-.42, -.17], [-.37, -.14]], .04); snow(p, [[.32, .19], [.38, .235], [.44, .29]], .035);
  },
  // a young grasshopper out the winter in dead grass
  hopper(p, sp = cast('Green-striped Grasshopper')) {
    const g = (n) => { for (let k = 0; k < n; k++) { const x = p.j(.42), t = p.j(.12), h = .35 + p.r() * .5; p.wash(smooth([[x - .008, -.38], [x + t * .4 - .01, -.42 + h * .6], [x + t, -.42 + h], [x + t * .4 + .01, -.42 + h * .6], [x + .008, -.38]]), k % 3 ? '#d3b679' : '#b8935a', .9); p.line(seg([x, -.38], [x + t * .4, -.42 + h * .6], [x + t, -.42 + h]), .9, '#4a3620', .8); } };
    g(30); p.shade(0, -.16, .42, .3); p.at(0, -.08, .47, .1, () => { const L = (pts, c, w = 1.6) => { const s = smooth(pts); p.solid(s, c, w); return s; }, c = sp.f;
      p.line(seg([.62, .16], [.72, .3], [.86, .36]), 1.7); p.line(seg([.6, .17], [.66, .34], [.76, .44]), 1.7); p.line(seg([.34, -.08], [.46, -.24], [.4, -.44]), 2.2); p.line(seg([.16, -.1], [.22, -.26], [.12, -.45]), 2.2);
      const ab = L([[.3, .1], [0, .12], [-.4, .04], [-.62, -.04], [-.4, -.14], [0, -.18], [.3, -.12]], mix(c, '#e8d99a', .3)); p.clip(ab, () => { for (let k = 0; k < 8; k++) p.line(seg([-.54 + k * .08, .16], [-.52 + k * .08, -.2]), 1); });
      L([[.3, .14], [.12, .14], [-.12, .04], [-.02, -.03], [.24, .0]], mix(c, '#3a4a20', .25));   // wing buds only: still a youngster
      const pr = L([[.22, .16], [.36, .27], [.5, .19], [.52, 0], [.44, -.14], [.26, -.13], [.2, 0]], c); p.clip(pr, () => p.line(seg([.2, .06], [.52, .08]), 3, sp.line)); const h = L([[.48, .2], [.62, .19], [.68, .04], [.6, -.15], [.5, -.12], [.47, .04]], mix(c, '#ffffff', .1)); p.solid(ell(.6, .1, .036, .05), '#33241f', 1); p.light(ell(.59, .12, .012, .014), .8);
      const f = L([[.14, -.12], [-.1, .2], [-.38, .43], [-.47, .43], [-.34, .16], [-.05, -.14]], c); p.clip(f, () => { for (let k = 0; k < 7; k++) p.line(seg([-.02 - k * .055, -.1 + k * .07], [-.1 - k * .05, .08 + k * .055]), 1.2, '#3a4a20', .9); }); p.line(seg([-.44, .43], [-.49, .02], [-.56, -.4]), 2.6, '#4f5a30'); p.line(seg([-.56, -.4], [-.38, -.43]), 2); }, .85);
    g(9); snow(p, [[-.5, -.45], [-.36, -.42], [-.16, -.42], [.04, -.4], [.22, -.42], [.38, -.42], [.5, -.45]], .085);
  },
};

/** One hiding place, as a Pen. Box -.55 to .55 both ways, centred. `kind` is a key of HIDES; `ink` false is the pencil.
 *  Give `name` (a CAST name) wherever you have it: the sleeper is then that species in its own colours, and a species
 *  with its own `art` in WINTER gets that drawing. */
function drawHide(kind, seed = 1, ink = true, name) {
  const p = new HidePen({ x: -.55, y: -.55, w: 1.1, h: 1.1 }, 560, ink, seed, .8), w = WINTER[name], sp = name && cast(name);
  HIDES[w && w.as === kind && w.art || kind](p, sp || undefined); return p;
}

// ---- what still stands above the snow; same rules as PLANTS (ground y = 0, top about y = 1) ----
const drift = (p, pts) => { const d = smooth(pts), g = p.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(d); g.restore(); p.wash(d, SNOW); p.line(d, .6, '#5c6f86', .9); };   // the snow each one stands in
const WINTER_PLANTS = {
  // a red-stemmed shrub, bare but for its buds
  twigs(p) {
    const stick = (pts, w0, w1, c) => { const o = limb(pts, w0, w1); p.wash(o, c); p.line(o, .8); };
    for (const [x, t, h, n] of [[-.05, -.22, .74, 2], [.04, .24, .8, 3], [0, .02, .97, 4]]) {
      const P = (q) => [x + t * q ** 1.4, h * q]; stick([P(0), P(.35), P(.7), P(1)], .026, .008, '#a4503c'); const tip = P(1); p.wash(ell(tip[0], tip[1], .009, .02), '#6e3a30', 1.1); p.line(ell(tip[0], tip[1], .009, .02), .7);
      for (let k = 0; k < n; k++) for (const s of [-1, 1]) { if (p.r() < .14) continue; const [bx, by] = P(.34 + k * .16 + p.j(.03)), l = (.17 - k * .026) * (.7 + p.r() * .55), up = 1 + p.r() * .6, e = [bx + s * l, by + l * up]; stick([[bx, by], [bx + s * l * .5, by + l * up * .34], e], .012, .006, k % 2 ? '#b05a44' : '#9c4836');
        if (p.r() < .55) { const m = [bx + s * l * .55, by + l * up * .4], f = [m[0] + s * l * .1 + p.j(.02), m[1] + l * .55]; stick([m, f], .007, .004, '#b05a44'); p.wash(ell(f[0], f[1], .006, .013), '#6e3a30', 1.1); }
        p.wash(ell(e[0], e[1], .008, .016, -s * .5), '#6e3a30', 1.1); p.line(ell(e[0], e[1], .008, .016, -s * .5), .7); if (p.r() < .5) { const m = [bx + s * l * .4, by + l * up * .27], w = smooth([[m[0] - .035, m[1] - .004], [m[0] - .02, m[1] + .022], [m[0] + .012, m[1] + .026], [m[0] + .035, m[1] + .008], [m[0], m[1] + .004]]); p.wash(w, SNOW); p.line(w, .6, '#5c6f86', .9); } }
    }
    drift(p, [[-.2, 0], [-.1, .035], [.03, .045], [.15, .03], [.22, 0], [0, -.012]]);
  },
  // coneflower heads, each in a cap of snow
  snowcap(p) {
    for (const [x, lean, h, r] of [[-.06, -.13, .62, .05], [.05, .17, .7, .052], [0, .03, .87, .064]]) {
      const o = limb([[x, 0], [x + lean * .4, h * .5], [x + lean, h]], .02, .013), hx = x + lean, y = h + .02; p.wash(o, '#8a6a48'); p.line(o, .8);
      for (let k = 0; k < 3; k++) { const b = h * (.22 + k * .16), s = k % 2 ? 1 : -1, bx = x + lean * (b / h) ** 1.3, q = smooth([[bx, b], [bx + .05 * s, b + .012], [bx + .085 * s, b - .05], [bx + .06 * s, b - .09], [bx + .05 * s, b - .03]]); p.wash(q, '#9a7448', .9); p.line(q, .7); }   // leaves gone to curls
      const d = smooth([[hx, y + r * 1.15], [hx + r * .75, y + r * .75], [hx + r, y - r * .1], [hx + r * .55, y - r * .7], [hx, y - r * .85], [hx - r * .55, y - r * .7], [hx - r, y - r * .1], [hx - r * .75, y + r * .75]]); p.wash(d, '#54382a'); p.line(d, 1);
      for (let k = 0; k < 46; k++) { const a = p.r() * 6.283, m = p.r() ** .5, px = hx + Math.cos(a) * r * m, py = y + Math.sin(a) * r * m; p.line(seg([px, py], [px + Math.cos(a) * r * .32, py + Math.abs(Math.sin(a)) * r * .3 + .006]), .7, k % 3 ? '#2f1e18' : '#b07a4a'); }
      const c = smooth([[hx - r * 1.12, y + r * .42], [hx - r * .98, y + r * 1.15], [hx - r * .35, y + r * 1.78], [hx + r * .45, y + r * 1.7], [hx + r * 1.02, y + r * 1.05], [hx + r * 1.1, y + r * .4], [hx + r * .5, y + r * .62], [hx, y + r * .46], [hx - r * .5, y + r * .66]]);
      p.g.save(); p.g.globalCompositeOperation = 'destination-out'; p.g.fill(c); p.g.restore(); p.wash(c, '#e8eff6'); p.clip(c, () => p.wash(ell(hx + r * .3, y + r * .5, r, r * .4), '#a9bdd4', .7)); p.line(c, .9);
    }
    drift(p, [[-.2, 0], [-.08, .035], [.05, .04], [.16, .028], [.21, 0], [0, -.012]]);
  },
  // little bluestem: the copper clump that stands all winter
  bluestem(p) {
    for (let k = 0; k < 24; k++) { const x = p.j(.09), t = x * 2 + p.j(.1), h = .32 + p.r() * .32; p.wash(smooth([[x - .006, 0], [x + t * .3 - .009, h * .55], [x + t * .9, h], [x + t * .3 + .009, h * .55], [x + .006, 0]]), ['#c4743c', '#a9542f', '#d99a5a', '#8f4a34'][k % 4], .85); p.line(seg([x, 0], [x + t * .3, h * .55], [x + t * .9, h]), .7, '#4a2a1e', .75); }
    for (let k = 0; k < 9; k++) { const x = p.j(.06), t = (k - 4) * .062 + p.j(.03), h = .74 + p.r() * .24, P = (q) => [x + t * q ** 1.6, h * q]; p.line(seg(P(0), P(.5), P(1)), 1.3, k % 2 ? '#9c4e2e' : '#b8683a');
      for (let n = 0; n < 5; n++) { const [a, b] = P(.52 + n * .11), s = (n + k) % 2 ? 1 : -1, e = [a + s * .035, b + .085]; p.line(seg([a, b], [a + s * .012, b + .05], e), 1, '#a5593a'); for (let m = 0; m < 5; m++) { const u = (m + 1) / 5; p.line(seg([a + (e[0] - a) * u, b + (e[1] - b) * u], [a + (e[0] - a) * u + s * .022 + p.j(.008), b + (e[1] - b) * u + .012 + p.j(.008)]), .7, '#f3e6cc'); } p.line(seg([a + s * .03, b + .07], [a + s * .048, b + .1]), .5, '#7a4630', .8); } }   // white tufts that catch low sun
    drift(p, [[-.2, 0], [-.1, .04], [.02, .05], [.14, .036], [.2, 0], [0, -.012]]);
  },
};
const WINTER_TALL = { twigs: 1, snowcap: .95, bluestem: .9 };   // sizes beside TALL
return { HIDES, drawHide, WINTER_PLANTS, WINTER_TALL };
})();
