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
  /** What stage it is and where, for the card. 62 characters at most, no similes. */
  say: string;
}

/** By the name in CAST. */
export const WINTER: Readonly<Record<string, WinterFact>> = {
  // butterflies
  'Monarch': { as: 'away', where: 'the mountain fir forests of central Mexico', say: 'Adults, in fir forests in central Mexico.' },
  'Viceroy': { as: 'rolledleaf', where: 'on a bare willow twig', say: 'Small caterpillar in a rolled leaf on a willow twig.' },
  'Red Admiral': { as: 'away', where: 'the southern states', say: 'Mostly in the southern states. Returns in spring.' },
  'Mourning Cloak': { as: 'bark', where: 'behind loose bark', say: 'Adult, behind loose bark. Out on warm days in March.' },
  'Tiger Swallowtail': { as: 'girdle', where: 'on a trunk or among fallen leaves', say: 'Chrysalis on a trunk or among fallen leaves.' },
  'Black Swallowtail': { as: 'girdle', where: 'on a dry stem', say: 'Chrysalis on a dry stem.' },
  'Spicebush Swallowtail': { as: 'girdle', where: 'on a twig or stem near spicebush', say: 'Chrysalis on a twig near spicebush.' },
  'Pipevine Swallowtail': { as: 'girdle', where: 'on a stem, trunk or rock face', say: 'Chrysalis on a stem, trunk or rock.' },
  'Zebra Swallowtail': { as: 'girdle', where: 'near a pawpaw thicket', say: 'Chrysalis near pawpaw trees.' },
  'Giant Swallowtail': { as: 'girdle', where: 'on a woody stem', say: 'Chrysalis on a woody stem.' },
  'Cabbage White': { as: 'girdle', where: 'on a stem, fence or wall', say: 'Chrysalis on a stem, fence or wall.' },
  'Orange Sulphur': { as: 'caterpillar', where: 'low in clover and alfalfa', say: 'Caterpillar or chrysalis, low in clover.' },
  'Clouded Sulphur': { as: 'caterpillar', where: 'low in the clover', say: 'Caterpillar or chrysalis, low in clover.' },
  'Pearl Crescent': { as: 'caterpillar', where: 'under dead leaves near asters', say: 'Half-grown caterpillar at the base of asters.' },
  'Silvery Checkerspot': { as: 'caterpillar', where: 'in the litter under sunflowers', say: 'Young caterpillar in leaf litter under sunflowers.' },
  'Silver-spotted Skipper': { as: 'litter', where: 'among fallen leaves', say: 'Chrysalis wrapped in leaves on the ground.' },
  'Zabulon Skipper': { as: 'caterpillar', where: 'at the base of woodland grasses', say: 'Caterpillar at the base of woodland grass.' },
  'Peck’s Skipper': { as: 'caterpillar', where: 'at the roots of the grass', say: 'Caterpillar or chrysalis at the roots of grass.' },
  'Fiery Skipper': { as: 'away', where: 'the southern states', say: 'In the southern states. None survive winter here.' },
  'Juvenal’s Duskywing': { as: 'caterpillar', where: 'under an oak, in fallen leaves', say: 'Full-grown caterpillar in fallen oak leaves.' },
  'Eastern Tailed-Blue': { as: 'caterpillar', where: 'in dry clover or a wild pea pod', say: 'Full-grown caterpillar in dry clover or a pea pod.' },
  'Spring Azure': { as: 'litter', where: 'under last year’s leaves', say: 'Chrysalis under last year’s leaves.' },
  'Summer Azure': { as: 'litter', where: 'under last year’s leaves', say: 'Chrysalis under last year’s leaves.' },
  'Eastern Pine Elfin': { as: 'litter', where: 'at the foot of a pine', say: 'Chrysalis in the needles under a pine.' },
  'Gray Hairstreak': { as: 'litter', where: 'among fallen leaves', say: 'Chrysalis in leaf litter.' },
  'Eastern Comma': { as: 'bark', where: 'behind bark or in a hollow log', say: 'Adult, behind bark or in a hollow log.' },
  'Question Mark': { as: 'bark', where: 'in a hollow log or behind bark', say: 'Adult, behind bark or in a hollow log. Many go south.' },
  'Compton Tortoiseshell': { as: 'bark', where: 'behind bark or under the eaves', say: 'Adult, behind bark or under eaves.' },
  'Milbert’s Tortoiseshell': { as: 'bark', where: 'behind bark or in a shed', say: 'Adult, behind bark or in a shed.' },
  'Painted Lady': { as: 'away', where: 'the deserts of the Southwest and Mexico', say: 'In the Southwest and Mexico. None survive winter here.' },
  'American Lady': { as: 'away', where: 'the southern states', say: 'In the southern states. Returns in spring.' },
  'Great Spangled Fritillary': { as: 'caterpillar', where: 'in the litter near violets', say: 'Newly hatched caterpillar in litter near violets.' },
  'Variegated Fritillary': { as: 'away', where: 'the southern states', say: 'In the southern states. Returns in summer.' },
  'Meadow Fritillary': { as: 'caterpillar', where: 'in the litter near violets', say: 'Half-grown caterpillar in litter near violets.' },
  'Common Buckeye': { as: 'away', where: 'the Deep South', say: 'In the Deep South. Returns by early summer.' },
  'Red-spotted Purple': { as: 'rolledleaf', where: 'on a bare cherry twig', say: 'Small caterpillar in a rolled leaf on a cherry twig.' },
  'Hackberry Emperor': { as: 'caterpillar', where: 'in curled leaves under a hackberry', say: 'Half-grown caterpillar in dead leaves under a hackberry.' },
  'Northern Pearly-eye': { as: 'caterpillar', where: 'by woodland grasses', say: 'Half-grown caterpillar at the base of woodland grass.' },
  'Little Wood Satyr': { as: 'caterpillar', where: 'at the base of the grass', say: 'Caterpillar at the base of the grass.' },
  'Common Wood-Nymph': { as: 'caterpillar', where: 'at the base of the grass', say: 'Newly hatched caterpillar at the base of the grass.' },
  // moths
  'Luna Moth': { as: 'leafcocoon', where: 'on the ground under a hickory or birch', say: 'Cocoon in a fallen leaf, on the ground.' },
  'Polyphemus Moth': { as: 'leafcocoon', where: 'on the ground, or hung from a twig', say: 'Cocoon wrapped in a leaf, on the ground or a twig.' },
  'Cecropia Moth': { as: 'cocoon', where: 'along a bare twig', say: 'Cocoon along a bare twig.' },
  'Imperial Moth': { as: 'pupa', where: 'in the soil under its tree', say: 'Pupa in the soil, without a cocoon.' },
  'Rosy Maple Moth': { as: 'pupa', where: 'in the soil under a maple', say: 'Pupa in the soil under a maple.' },
  'White-lined Sphinx': { as: 'away', where: 'the south and Southwest', say: 'Mostly in the south and Southwest.' },
  'Snowberry Clearwing': { as: 'feltcocoon', where: 'in leaf litter near honeysuckle', say: 'Thin cocoon in leaf litter near honeysuckle.' },
  'Isabella Tiger Moth': { as: 'woollybear', where: 'curled under a log or leaves', say: 'Caterpillar under a log or leaves. It survives freezing.' },
  'Virginian Tiger Moth': { as: 'feltcocoon', where: 'in the leaf litter', say: 'Hairy cocoon in leaf litter.' },
  'Giant Leopard Moth': { as: 'woollybear', where: 'under loose bark or a log', say: 'Caterpillar under loose bark or a log.' },
  'Virginia Ctenucha': { as: 'caterpillar', where: 'at the base of the grass', say: 'Caterpillar at the base of the grass.' },
  'Yellow-collared Scape Moth': { as: 'caterpillar', where: 'down among the grass stems', say: 'Probably a caterpillar, low in the grass.' },
  'Eight-spotted Forester': { as: 'woodpupa', where: 'in rotten wood or soil near grapevines', say: 'Pupa in rotten wood or soil near grapevines.' },
  'Grapevine Epimenis': { as: 'woodpupa', where: 'in soft dead wood near grapevines', say: 'Pupa in soft dead wood near grapevines.' },
  'Banded Tussock Moth': { as: 'feltcocoon', where: 'in the leaf litter', say: 'Hairy cocoon in leaf litter.' },
  'Milkweed Tussock Moth': { as: 'feltcocoon', where: 'in the litter near milkweed', say: 'Hairy cocoon in litter near milkweed.' },
  'Eastern Tent Moth': { as: 'eggband', where: 'around a cherry twig', say: 'A band of eggs around a cherry twig.' },
  'Spongy Moth': { as: 'eggmass', where: 'on a tree trunk', say: 'Eggs on a tree trunk, under tan hairs.' },
  'Ailanthus Webworm Moth': { as: 'away', where: 'the far south', say: 'In the far south. Probably none survive winter here.' },
  'American Dagger': { as: 'feltcocoon', where: 'on the ground, under leaves or bark', say: 'Cocoon on the ground, under leaves or bark.' },
  'Green Cloverworm Moth': { as: 'away', where: 'the southern states', say: 'In the southern states. Returns in spring.' },
  'Fall Webworm Moth': { as: 'feltcocoon', where: 'under leaves or bark, near its tree', say: 'Thin cocoon under leaves or bark.' },
  'Pale Beauty': { as: 'twigcaterpillar', where: 'flat against the bark of a twig', say: 'Caterpillar, flat against a twig.' },
  'Chickweed Geometer': { as: 'litter', where: 'at ground level, near chickweed', say: 'Pupa at ground level near chickweed.' },
  'Tulip-tree Beauty': { as: 'litter', where: 'on the ground near its tree', say: 'Pupa under leaves near its tree.' },
  'Large Maple Spanworm Moth': { as: 'eggs', where: 'somewhere in the woods', say: 'Probably an egg. Sources disagree.' },
  'Large Lace-border': { as: 'caterpillar', where: 'in the litter and low plants', say: 'Part-grown caterpillar in the litter.' },
  'Half-wing Moth': { as: 'litter', where: 'in leaf litter or loose soil', say: 'Pupa in leaf litter. Adults fly in late winter.' },
  'Speckled Green Fruitworm Moth': { as: 'pupa', where: 'in the soil under the trees', say: 'Pupa in the soil under trees.' },
  'White-dotted Prominent': { as: 'pupa', where: 'in the soil under an oak', say: 'Pupa in the soil under an oak.' },
  'White Underwing': { as: 'eggs', where: 'in the bark of a poplar or aspen', say: 'Eggs in the bark of a poplar or aspen.' },
  // bees and wasps
  'Common Eastern Bumble Bee': { as: 'burrow', where: 'a few inches down in loose soil', say: 'A young queen, alone in loose soil.' },
  'Brown-belted Bumble Bee': { as: 'burrow', where: 'in a small hole in the soil', say: 'A mated queen, alone in the soil.' },
  'Two-spotted Bumble Bee': { as: 'burrow', where: 'in a small hole in the soil', say: 'A mated queen, alone in the soil.' },
  'Tricolored Bumble Bee': { as: 'burrow', where: 'in loose soil on a shady bank', say: 'A mated queen, alone in a shady bank.' },
  'American Bumble Bee': { as: 'burrow', where: 'in a small hole in the soil', say: 'A mated queen, alone in the soil.' },
  'Eastern Carpenter Bee': { as: 'gallery', where: 'in its tunnels in dry wood', say: 'Young adults in their tunnel in dry wood.' },
  'Western Honey Bee': { as: 'hive', where: 'in a hive or hollow tree', say: 'Awake, clustered around the queen for warmth.' },
  'Cellophane Bee': { as: 'cell', where: 'underground, below its small mound', say: 'Adult in its underground cell, until March or April.' },
  'Two-spotted Longhorn Bee': { as: 'cell', where: 'underground, in the nest it hatched in', say: 'Grub in its underground cell.' },
  'Northern Paper Wasp': { as: 'crevice', where: 'behind bark or in a wall crack', say: 'Mated queens, behind bark or in a wall crack.' },
  'European Paper Wasp': { as: 'crevice', where: 'in a wall, attic or hollow', say: 'Mated queens, in a wall, attic or hollow.' },
  'Eastern Yellowjacket': { as: 'crevice', where: 'under bark or a rotting log', say: 'A mated queen, alone under bark or a log.' },
  'Bald-faced Hornet': { as: 'crevice', where: 'under bark or in a rotten log', say: 'A mated queen, alone under bark or in a log.' },
  'Eastern Cicada-killer': { as: 'cell', where: 'deep in sandy soil', say: 'Grub in a cocoon, deep in sandy soil.' },
  'Great Golden Digger Wasp': { as: 'cell', where: 'in the soil, down an old burrow', say: 'Grub in an old burrow in the soil.' },
  'Blue-winged Scoliid Wasp': { as: 'cell', where: 'under the lawn', say: 'Grub in a cocoon under the lawn.' },
  'Black Carpenter Ant': { as: 'gallery', where: 'deep in a dead tree', say: 'Part of the colony, deep in a dead tree.' },
  'Winter Ant': { as: 'gallery', art: 'antnest', where: 'in deep nests under oaks', say: 'Awake, in deep nests. Feeds on mild winter days.' },
  // flies
  'Narrow-headed Marsh Fly': { as: 'pupa', where: 'in wet mud and rotting leaves', say: 'Probably young, in wet mud. Little studied.' },
  'Black-shouldered Drone Fly': { as: 'pupa', where: 'near muddy, leafy water', say: 'Probably young, near muddy water. Little studied.' },
  'Margined Calligrapher': { as: 'pupa', where: 'in the soil or on dead plants', say: 'Pupa in the soil or on dead plants.' },
  'Eastern Calligrapher': { as: 'pupa', where: 'in the soil or on dead plants', say: 'Pupa in the soil or on dead plants.' },
  'Greater Bee Fly': { as: 'pupa', where: 'underground, in a wild bee’s nest', say: 'Pupa underground, in a wild bee’s nest.' },
  // beetles
  'Asian Lady Beetle': { as: 'cluster', where: 'in wall cracks, attics and window frames', say: 'Adults in groups, in walls, attics and window frames.' },
  'Seven-spotted Lady Beetle': { as: 'cluster', where: 'under leaves at the base of a plant', say: 'Adults in small groups, under leaves.' },
  'Spotted Pink Lady Beetle': { as: 'cluster', where: 'in litter at the edge of a field', say: 'Adults in groups, in litter at the edge of a field.' },
  'Six-spotted Tiger Beetle': { as: 'burrow', where: 'in a burrow in a woodland path', say: 'Adult, in a burrow in a woodland path.' },
  'Bronzed Tiger Beetle': { as: 'burrow', where: 'in a sandy bank above the water', say: 'Adult, in a burrow in a sandy bank.' },
  'Japanese Beetle': { as: 'grub', where: 'under the lawn, below the frost', say: 'Grub under the lawn, below the frost.' },
  'Green June Beetle': { as: 'grub', where: 'deep in grassy soil', say: 'Grub, deep in grassy soil.' },
  'Grapevine Beetle': { as: 'wood', where: 'in a rotting stump', say: 'Grub in a rotting stump.' },
  'Goldenrod Soldier Beetle': { as: 'softgrub', where: 'in the soil and litter', say: 'Larva in soil and litter.' },
  'Margined Leatherwing': { as: 'softgrub', where: 'in the soil and litter', say: 'Larva in soil and litter.' },
  'Red Milkweed Beetle': { as: 'root', art: 'rootgrub', where: 'in the roots of milkweed', say: 'Grub in the roots of milkweed.' },
  'White-spotted Sawyer': { as: 'wood', where: 'inside a dead pine', say: 'Grub in its tunnel inside a dead pine.' },
  'Locust Borer': { as: 'wood', where: 'just under the bark of a black locust', say: 'Grub just under the bark of a black locust.' },
  'Winter Firefly': { as: 'crevice', where: 'in the bark of a big tree', say: 'Adult, in the bark of a big tree.' },
  'Big Dipper Firefly': { as: 'glow', where: 'in the soil', say: 'Larva in the soil. It already glows.' },
  'Black Firefly': { as: 'glow', where: 'in damp soil or a rotten log', say: 'Larva in damp soil or a rotten log. It glows.' },
  'Spotted Cucumber Beetle': { as: 'away', where: 'the southern states', say: 'Mostly in the southern states. Returns in spring.' },
  'Dogbane Leaf Beetle': { as: 'grub', where: 'in the soil by dogbane roots', say: 'Probably a grub, in the soil by dogbane roots.' },
  'Swamp Milkweed Leaf Beetle': { as: 'leafbed', where: 'under leaves near milkweed', say: 'Adult, under leaves near milkweed.' },
  'Horned Passalus': { as: 'gallery', where: 'inside a rotting log', say: 'Adults, in tunnels inside a rotting log.' },
  'Reddish-brown Stag Beetle': { as: 'wood', where: 'in a rotting log or stump', say: 'Grub in a rotting log or stump.' },
  'American Carrion Beetle': { as: 'leafbed', where: 'under litter and loose soil', say: 'Adult, under litter and loose soil.' },
  // bugs
  'Eastern Boxelder Bug': { as: 'cluster', where: 'in cracks of walls and bark', say: 'Adults in groups, in cracks of walls and bark.' },
  'Large Milkweed Bug': { as: 'away', where: 'the southern states', say: 'In the southern states. None survive winter here.' },
  'Small Milkweed Bug': { as: 'leafbed', where: 'under leaves near milkweed', say: 'Adult, under leaves near milkweed.' },
  'Western Conifer Seed Bug': { as: 'crevice', where: 'behind bark, or in your attic', say: 'Adult, behind bark or in an attic.' },
  'Wheel Bug': { as: 'eggs', where: 'on a trunk or branch', say: 'A block of eggs on a trunk or branch.' },
  'Pale Green Assassin Bug': { as: 'leafbed', where: 'among fallen leaves', say: 'Nearly grown nymph under fallen leaves.' },
  'Brown Marmorated Stink Bug': { as: 'crevice', where: 'under bark, or behind a curtain', say: 'Adult, under bark or in a house.' },
  'Green Stink Bug': { as: 'leafbed', where: 'under leaves in the woods', say: 'Adult, under leaves in the woods.' },
  'Scissor Grinder Cicada': { as: 'root', where: 'in the soil, on a tree root', say: 'Nymph on a tree root. It stays there for years.' },
  // dragonflies and damselflies
  'Common Whitetail': { as: 'nymph', where: 'in the mud of a pond', say: 'Nymph in the mud of a pond.' },
  'Twelve-spotted Skimmer': { as: 'nymph', where: 'on the bottom of a pond', say: 'Nymph on the bottom of a pond.' },
  'Widow Skimmer': { as: 'nymph', where: 'on the bottom of a pond', say: 'Nymph on the bottom of a pond.' },
  'Slaty Skimmer': { as: 'nymph', where: 'at the bottom of a wooded pond', say: 'Nymph at the bottom of a wooded pond.' },
  'Chalk-fronted Corporal': { as: 'nymph', where: 'in a boggy lake', say: 'Nymph in a boggy lake.' },
  'Common Green Darner': { as: 'away', where: 'the Gulf states, Mexico and beyond', say: 'Adults flew south. Some nymphs stay in ponds here.' },
  'Eastern Pondhawk': { as: 'nymph', where: 'among weeds in a pond', say: 'Nymph among pond weeds.' },
  'Blue Dasher': { as: 'nymph', where: 'among weeds in a pond', say: 'Nymph among pond weeds.' },
  'Autumn Meadowhawk': { as: 'pondeggs', where: 'in mud and moss at the pond’s edge', say: 'Eggs in mud and moss at the edge of a pond.' },
  'Eastern Amberwing': { as: 'nymph', where: 'on the bottom of a warm pond', say: 'Nymph on the bottom of a warm pond.' },
  'Halloween Pennant': { as: 'nymph', where: 'in a weedy pond', say: 'Nymph in a weedy pond.' },
  'Calico Pennant': { as: 'nymph', where: 'in a weedy pond', say: 'Nymph in a weedy pond.' },
  'Ebony Jewelwing': { as: 'damsel', where: 'in roots at the edge of a stream', say: 'Nymph in roots at the edge of a stream.' },
  'Eastern Forktail': { as: 'damsel', where: 'among pond weeds', say: 'Nymph among pond weeds.' },
  'Fragile Forktail': { as: 'damsel', where: 'among pond weeds', say: 'Nymph among pond weeds.' },
  'Blue-fronted Dancer': { as: 'damsel', where: 'in a slow river', say: 'Nymph among stones in a slow river.' },
  // grasshoppers, katydids and mantises
  'Two-striped Grasshopper': { as: 'soileggs', where: 'an inch or two down in the soil', say: 'Eggs, an inch or two down in the soil.' },
  'Differential Grasshopper': { as: 'soileggs', where: 'in the soil of a weedy edge', say: 'Eggs, in the soil of a weedy edge.' },
  'Green-striped Grasshopper': { as: 'hopper', where: 'at the base of the grass', say: 'Nearly grown nymph at the base of the grass.' },
  'Carolina Grasshopper': { as: 'soileggs', where: 'in bare, packed soil', say: 'Eggs, in bare, packed soil.' },
  'Common True Katydid': { as: 'eggs', where: 'in the bark of a tree', say: 'Eggs, tucked into the bark of a tree.' },
  'Chinese Mantis': { as: 'eggcase', where: 'on a stiff stem', say: 'A foam case of 100 or more eggs on a stem.' },
  'Carolina Mantis': { as: 'eggcase', where: 'on a twig or trunk', say: 'A flat case of eggs on a twig or trunk.' },
};

/** The drawing for a species' winter, or null when it is away. */
export function hideOf(name: string): HideKind | null {
  const fact = WINTER[name];
  if (!fact || fact.as === 'away') return null;
  return fact.art ?? fact.as;
}
