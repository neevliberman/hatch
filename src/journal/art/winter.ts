// Winter: the meadow looks empty, but nearly every insect is still in it, as an egg, a cocoon, a grub or a sleeping adult.
// This says how each species in CAST (species.ts) spends the cold in the Midwest, about 40 to 45 degrees north.
//
// Where guides disagree or nobody has looked closely, the sentence is general on purpose. The drawings are in hides.ts,
// which only a winter meadow needs to load.

/** A hiding place, drawn in hides.ts. */
export type HideKind =
  | 'cocoon' | 'leafcocoon' | 'feltcocoon' | 'girdle' | 'pupa' | 'litter' | 'woodpupa' | 'eggband' | 'eggs'
  | 'eggmass' | 'eggcase' | 'soileggs' | 'pondeggs' | 'caterpillar' | 'woollybear' | 'rolledleaf' | 'bark' | 'crevice'
  | 'burrow' | 'cluster' | 'hive' | 'nymph' | 'damsel' | 'wood' | 'gallery' | 'antnest' | 'root' | 'rootgrub' | 'grub'
  | 'softgrub' | 'glow' | 'cell' | 'leafbed' | 'twigcaterpillar' | 'hopper';

export interface WinterFact {
  /** How it spends the winter. 'away': it leaves, or dies back here and returns from the south. */
  as: HideKind | 'away';
  /** Its own drawing, where the usual one for `as` will not do. */
  art?: HideKind;
  /** A place, to follow "Look" or stand alone. */
  where: string;
  /** One plain sentence for the card, 90 characters at most. */
  say: string;
}

/** By the name in CAST. */
export const WINTER: Readonly<Record<string, WinterFact>> = {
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

/** The drawing for a species' winter, or null when it is away. */
export function hideOf(name: string): HideKind | null {
  const fact = WINTER[name];
  if (!fact || fact.as === 'away') return null;
  return fact.art ?? fact.as;
}
