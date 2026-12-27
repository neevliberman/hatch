// Who lives in this prairie, when each stage of its life is there, and where in the prairie that stage is.
//
// A date window is one of three things, and says which:
//   photos  the middle 96 of every 100 dated photos of that stage on iNaturalist, 40.3-43.6 N, 91.2-86.0 W (pipeline/prairie/windows.py); `n` is how many.
//           The woolly bear's spring is different: it fills the weeks between its winter and summer rows, because photos show it out
//           all through them; `n` is the photos of those weeks (pipeline/stages/dates.py)
//   source  a published date or life history
//   worked  worked out here from the adults' dates and a published life history
// No numbers of insects anywhere: nobody has counted them here.
import type { Place } from './rules.ts';

export type Basis = 'photos' | 'source' | 'worked';
export type Form = 'egg' | 'young' | 'pupa' | 'adult' | 'nest';
export interface Stage {
  form: Form;
  /** what a reader calls it */
  is: string;
  /** month-day, first and last; may run over New Year */
  from: string;
  to: string;
  place: Place;
  basis: Basis;
  n?: number;
}
export interface Kind {
  id: string;
  name: string;
  latin: string;
  /** folder of its 3D body, if it has one */
  exo?: string;
  /** mm: across the wings, or along the body */
  mm: number;
  group: 'butterfly' | 'moth' | 'bee' | 'wasp' | 'hopper' | 'beetle';
  /** what its young live on, as they are named in plants.ts */
  eats: string;
  stages: readonly Stage[];
  /** the one thing worth knowing about it for a mower or a fire */
  note: string;
  sources: readonly (keyof typeof SOURCES)[];
  /** listed as threatened in Illinois: the page never says where it lives */
  rare?: boolean;
}

export const SOURCES = {
  photos: { name: 'iNaturalist, research-grade photos with the life stage marked', url: 'https://www.inaturalist.org' },
  mjv: { name: 'Monarch Joint Venture, Mowing for monarchs', url: 'https://icap.sustainability.illinois.edu/files/project/3316/MowingForMonarchs%281%29.pdf' },
  knight: { name: 'Knight and others 2019, Strategic mowing of roadside milkweeds', url: 'https://doi.org/10.1016/j.gecco.2019.e00678' },
  isu: { name: 'Iowa State University, How butterflies overwinter', url: 'https://yardandgarden.extension.iastate.edu/article/2010/3-17/butterfly.html' },
  borer: { name: 'US Fish and Wildlife Service, Rattlesnake-master borer moth report, 2020', url: 'https://www.fws.gov/carp/sites/default/files/documents/Rattlesnake-masterBorerMoth_SSAFinalReport_V1.1_March2020_FINAL.pdf' },
  rusty: { name: 'US Fish and Wildlife Service, Rusty patched bumble bee conservation measures, 2026', url: 'https://www.fws.gov/sites/default/files/documents/2026-07/20260630_minimum-rpbb-conservation-measures.pdf' },
  panzer: { name: 'Panzer 2002, Compatibility of prescribed burning with the conservation of insects', url: 'https://doi.org/10.1046/j.1523-1739.2002.01077.x' },
  humbert: { name: 'Humbert and others 2012, Uncut grass refuges and grasshoppers', url: 'https://doi.org/10.1016/j.biocon.2012.03.015' },
  msu: { name: 'Michigan State University, Milkweed tussock moth', url: 'https://www.canr.msu.edu/news/milkweed_tussock_moth_larvae_feed_on_common_milkweed' },
  mdcIsabella: { name: 'Missouri Department of Conservation, Isabella tiger moth', url: 'https://mdc.mo.gov/discover-nature/field-guide/isabella-tiger-moth-woolly-bear-woolly-worm' },
  mdcHopper: { name: 'Missouri Department of Conservation, Differential grasshopper', url: 'https://mdc.mo.gov/discover-nature/field-guide/differential-grasshopper' },
  bamona: { name: "Butterflies and Moths of North America, Peck's skipper", url: 'https://www.butterfliesandmoths.org/species/Polites-peckius' },
  cycnia: { name: 'Minnesota Seasons, Delicate cycnia', url: 'https://www.minnesotaseasons.com/Insects/delicate_cycnia.html' },
  cosewic: { name: 'COSEWIC 2018, Red-tailed leafhopper report', url: 'https://www.canada.ca/en/environment-climate-change/services/species-risk-public-registry/cosewic-assessments-status-reports/red-tailed-leafhopper-2018.html' },
  idnr: { name: 'Illinois Department of Natural Resources, Brown-belted bumble bee', url: 'https://dnr.illinois.gov/education/wildaboutpages/wildaboutinvertebrates/wildaboutnativebees/family-apidae/wabwbrownbeltedbumblebee.html' },
  xerces: { name: 'Xerces Society, Firefly guidelines', url: 'https://xerces.org/sites/default/files/publications/19-049_01_Firefly guidelines_web_1.pdf' },
  digger: { name: 'Missouri Department of Conservation, Great golden digger wasp', url: 'https://mdc.mo.gov/discover-nature/field-guide/great-golden-digger-wasp' },
  killer: { name: 'University of Illinois Extension, Cicada killers', url: 'https://extension.illinois.edu/blogs/good-growing/2026-07-24-cicada-killers-summers-misunderstood-giants' },
  polistes: { name: 'Baker and Potter 2020, Paper wasps and monarchs in urban gardens', url: 'https://doi.org/10.1038/s41598-020-66621-6' },
} as const;

const s = (form: Form, is: string, from: string, to: string, place: Place, basis: Basis, n?: number): Stage => ({ form, is, from, to, place, basis, ...(n ? { n } : {}) });

export const CAST: readonly Kind[] = [
  {
    id: 'monarch', name: 'Monarch', latin: 'Danaus plexippus', exo: 'monarch', mm: 95, group: 'butterfly', eats: 'milkweed',
    stages: [
      s('egg', 'eggs on milkweed leaves', '05-16', '08-26', 'high', 'photos', 429),
      s('young', 'caterpillars on milkweed', '06-01', '09-22', 'high', 'photos', 5598),
      s('pupa', 'chrysalis hung from a leaf or stem', '06-12', '10-07', 'high', 'photos', 367),
      s('adult', 'butterflies', '05-27', '10-07', 'air', 'photos', 3000),
    ],
    note: 'Milkweed cut in July grows back soft, and more of the smallest caterpillars live on it. The caterpillars there on the day are lost.',
    sources: ['photos', 'mjv', 'knight'],
  },
  {
    id: 'swallowtail', name: 'Black swallowtail', latin: 'Papilio polyxenes', exo: 'black-swallowtail', mm: 85, group: 'butterfly', eats: 'alexanders',
    stages: [
      s('egg', 'eggs on golden Alexanders', '05-20', '09-27', 'high', 'photos', 41),
      s('young', 'caterpillars on golden Alexanders', '05-31', '10-19', 'high', 'photos', 2983),
      s('pupa', 'chrysalis tied to a dead stem, all winter', '06-15', '05-20', 'high', 'source'),
      s('adult', 'butterflies', '05-04', '09-26', 'air', 'photos', 3000),
    ],
    note: 'It spends the winter in a chrysalis on a dead stem, so a winter mowing takes it.',
    sources: ['photos', 'isu'],
  },
  {
    id: 'viceroy', name: 'Viceroy', latin: 'Limenitis archippus', exo: 'viceroy', mm: 72, group: 'butterfly', eats: 'willow',
    stages: [
      s('egg', 'eggs on willow leaf tips', '06-05', '09-15', 'high', 'worked'),
      s('young', 'small caterpillar in a rolled willow leaf, all winter', '09-01', '05-31', 'high', 'source'),
      s('young', 'caterpillars on willow', '04-29', '09-07', 'high', 'photos', 67),
      s('pupa', 'chrysalis on willow', '05-15', '09-15', 'high', 'worked'),
      s('adult', 'butterflies', '05-29', '10-01', 'air', 'photos', 2374),
    ],
    note: 'Half-grown caterpillars winter on the willow itself, in a rolled leaf tied to the twig.',
    sources: ['photos', 'isu'],
  },
  {
    id: 'woodnymph', name: 'Common wood-nymph', latin: 'Cercyonis pegala', exo: 'common-wood-nymph', mm: 58, group: 'butterfly', eats: 'bigbluestem',
    stages: [
      s('egg', 'eggs on grass', '07-20', '09-25', 'low', 'worked'),
      s('young', 'newly hatched caterpillars at the foot of the grass, all winter', '09-01', '04-20', 'litter', 'source'),
      s('young', 'caterpillars on grass', '04-10', '06-30', 'low', 'worked'),
      s('pupa', 'chrysalis on grass', '06-01', '07-20', 'low', 'worked'),
      s('adult', 'butterflies', '06-22', '09-03', 'air', 'photos', 643),
    ],
    note: 'One generation a year. If a fire takes the caterpillars, none fly that summer from the burned part.',
    sources: ['photos', 'isu', 'panzer'],
  },
  {
    id: 'peck', name: "Peck's skipper", latin: 'Polites peckius', exo: 'pecks-skipper', mm: 25, group: 'butterfly', eats: 'dropseed',
    stages: [
      s('egg', 'eggs on grass', '06-01', '09-25', 'low', 'worked'),
      s('young', 'caterpillars in tied grass blades', '06-10', '10-15', 'low', 'worked'),
      s('pupa', 'caterpillars and chrysalids in dead grass, all winter', '10-01', '05-31', 'litter', 'source'),
      s('adult', 'butterflies', '05-28', '09-30', 'air', 'photos', 2177),
    ],
    note: 'Two broods, so some stage is always in the grass.',
    sources: ['photos', 'bamona'],
  },
  {
    id: 'tailedblue', name: 'Eastern tailed-blue', latin: 'Cupido comyntas', exo: 'eastern-tailed-blue', mm: 24, group: 'butterfly', eats: 'indigo',
    stages: [
      s('egg', 'eggs on flower buds of the pea family', '05-12', '09-25', 'high', 'worked'),
      s('young', 'caterpillars in flowers and pods', '05-20', '10-10', 'high', 'worked'),
      s('young', 'full-grown caterpillar in old pods and litter, all winter', '09-25', '04-25', 'litter', 'source'),
      s('pupa', 'chrysalis in litter', '04-15', '05-20', 'litter', 'worked'),
      s('adult', 'butterflies', '05-09', '10-01', 'air', 'photos', 1981),
    ],
    note: 'The caterpillars live inside flowers and pods, the first thing a mower takes.',
    sources: ['photos', 'isu'],
  },
  {
    id: 'crescent', name: 'Pearl crescent', latin: 'Phyciodes tharos', exo: 'pearl-crescent', mm: 34, group: 'butterfly', eats: 'aster',
    stages: [
      s('egg', 'eggs under aster leaves', '05-15', '09-20', 'low', 'worked'),
      s('young', 'caterpillars low on asters', '05-25', '10-10', 'low', 'worked'),
      s('young', 'half-grown caterpillars at the foot of asters, all winter', '10-01', '05-05', 'litter', 'source'),
      s('pupa', 'chrysalis on stems near the ground', '04-25', '09-25', 'low', 'worked'),
      s('adult', 'butterflies', '05-09', '10-04', 'air', 'photos', 3000),
    ],
    note: 'It lives low on the asters. A high mower passes over it.',
    sources: ['photos', 'isu'],
  },
  {
    id: 'fritillary', name: 'Great spangled fritillary', latin: 'Speyeria cybele', exo: 'great-spangled-fritillary', mm: 80, group: 'butterfly', eats: 'violet',
    stages: [
      s('egg', 'eggs dropped near violets', '08-15', '09-30', 'litter', 'worked'),
      s('young', 'newly hatched caterpillars in dead leaves, all winter', '09-10', '04-20', 'litter', 'source'),
      s('young', 'caterpillars on violets, at night', '04-15', '06-15', 'low', 'worked'),
      s('pupa', 'chrysalis near the ground', '05-20', '06-25', 'low', 'worked'),
      s('adult', 'butterflies', '06-07', '09-18', 'air', 'photos', 1359),
    ],
    note: 'It winters in dead leaves near violets. A high mower misses it, a fire does not.',
    sources: ['photos', 'isu', 'panzer'],
  },
  {
    id: 'tussock', name: 'Milkweed tussock moth', latin: 'Euchaetes egle', exo: 'euchaetes-egle', mm: 38, group: 'moth', eats: 'milkweed',
    stages: [
      s('egg', 'egg clusters under milkweed leaves', '06-08', '08-05', 'high', 'worked'),
      s('young', 'caterpillars in groups on milkweed', '07-11', '09-15', 'high', 'photos', 2262),
      s('pupa', 'cocoon in dead leaves, all winter', '08-15', '06-15', 'litter', 'source'),
      s('adult', 'moths, at night', '06-04', '07-28', 'air', 'photos', 53),
    ],
    note: 'It eats the older milkweed that monarchs pass over.',
    sources: ['photos', 'msu'],
  },
  {
    id: 'cycnia', name: 'Delicate cycnia', latin: 'Cycnia tenera', exo: 'cycnia-tenera', mm: 36, group: 'moth', eats: 'milkweed',
    stages: [
      s('egg', 'eggs under dogbane leaves', '06-01', '09-05', 'high', 'worked'),
      s('young', 'caterpillars on dogbane and milkweed', '06-25', '10-06', 'high', 'photos', 46),
      s('pupa', 'cocoon in dead leaves, all winter', '09-15', '06-10', 'litter', 'worked'),
      s('adult', 'moths, at night', '05-27', '09-02', 'air', 'photos', 213),
    ],
    note: 'It answers a hunting bat with clicks of its own.',
    sources: ['photos', 'cycnia'],
  },
  {
    id: 'isabella', name: 'Isabella tiger moth', latin: 'Pyrrharctia isabella', exo: 'isabella-tiger-moth', mm: 52, group: 'moth', eats: 'anything',
    stages: [
      s('young', 'woolly bear under dead grass, all winter', '10-10', '04-25', 'litter', 'source'),
      s('young', 'woolly bears out again in spring, on the ground', '04-26', '05-31', 'litter', 'photos', 109),
      s('pupa', 'cocoon of its own hairs, on the ground', '04-15', '06-01', 'litter', 'source'),
      s('young', 'woolly bears on low plants', '06-01', '11-05', 'low', 'worked'),
      s('adult', 'moths, at night', '05-09', '09-09', 'air', 'photos', 830),
    ],
    note: 'The woolly bear. It eats almost any low plant and winters under dead grass.',
    sources: ['photos', 'mdcIsabella'],
  },
  {
    id: 'borer', name: 'Rattlesnake-master borer moth', latin: 'Papaipema eryngii', mm: 42, group: 'moth', eats: 'rattlesnake', rare: true,
    stages: [
      s('egg', 'eggs in the creases of rattlesnake master leaves, all winter', '09-20', '06-05', 'low', 'source'),
      s('young', 'caterpillar in the stem, moving down', '05-25', '06-25', 'high', 'source'),
      s('young', 'caterpillar in the root', '06-20', '08-20', 'soil', 'source'),
      s('pupa', 'chrysalis in the root or soil', '08-15', '09-20', 'soil', 'source'),
      s('adult', 'moths, at night', '09-15', '10-20', 'air', 'source'),
    ],
    note: 'Listed as threatened in Illinois. From late June to mid-September it is underground. The rest of the year a fire kills it. Mowing at 6 to 10 inches in fall and winter should not harm it.',
    sources: ['borer'],
  },
  {
    id: 'leafhopper', name: 'Red-tailed prairie leafhopper', latin: 'Aflexia rubranura', mm: 4, group: 'hopper', eats: 'dropseed', rare: true,
    stages: [
      s('egg', 'eggs inside prairie dropseed, all winter', '09-01', '05-20', 'low', 'source'),
      s('young', 'young on dropseed', '05-15', '08-31', 'low', 'worked'),
      s('adult', 'adults on dropseed; most cannot fly', '06-15', '10-10', 'low', 'worked'),
    ],
    note: 'Listed as threatened in Illinois. It lives on one grass, prairie dropseed, and most cannot fly back after a fire.',
    sources: ['cosewic', 'panzer'],
  },
  {
    id: 'brownbelted', name: 'Brown-belted bumble bee', latin: 'Bombus griseocollis', exo: 'brown-belted-bumble-bee', mm: 17, group: 'bee', eats: 'flowers',
    stages: [
      s('nest', 'nest on the ground, under dead grass', '05-20', '09-25', 'surface', 'source'),
      s('adult', 'queens, then workers, then males', '05-04', '09-04', 'air', 'photos', 1098),
      s('adult', 'young queens asleep in the soil', '08-20', '05-10', 'soil', 'source'),
    ],
    note: 'It nests on top of the ground. A low mower or a fire in summer takes the whole nest.',
    sources: ['photos', 'idnr', 'rusty'],
  },
  {
    id: 'impatiens', name: 'Common eastern bumble bee', latin: 'Bombus impatiens', exo: 'common-eastern-bumble-bee', mm: 14, group: 'bee', eats: 'flowers',
    stages: [
      s('nest', 'nest in an old mouse burrow', '05-01', '10-20', 'soil', 'source'),
      s('adult', 'queens, then workers, then males', '04-26', '10-21', 'air', 'photos', 2097),
      s('adult', 'young queens asleep in the soil', '10-01', '05-01', 'soil', 'source'),
    ],
    note: 'Its nest is safe underground, but the colony needs flowers every week from April to October.',
    sources: ['photos', 'rusty'],
  },
  {
    id: 'digger', name: 'Great golden digger wasp', latin: 'Sphex ichneumoneus', exo: 'great-golden-digger', mm: 23, group: 'wasp', eats: 'katydids',
    stages: [
      s('young', 'young in burrows, 3 to 12 inches down', '07-05', '06-30', 'soil', 'source'),
      s('adult', 'wasps on flowers and at their burrows', '06-27', '09-22', 'air', 'photos', 348),
    ],
    note: 'It drags katydids into burrows for its young, deeper than any mower or fire reaches.',
    sources: ['photos', 'digger'],
  },
  {
    id: 'cicadakiller', name: 'Eastern cicada killer', latin: 'Sphecius speciosus', exo: 'eastern-cicada-killer', mm: 35, group: 'wasp', eats: 'cicadas',
    stages: [
      s('young', 'young in burrows, 6 to 10 inches down', '07-15', '07-10', 'soil', 'source'),
      s('adult', 'wasps at their burrows', '07-03', '09-12', 'air', 'photos', 309),
    ],
    note: 'It digs in bare soil. A patch opened by fire suits it.',
    sources: ['photos', 'killer'],
  },
  {
    id: 'paperwasp', name: 'European paper wasp', latin: 'Polistes dominula', exo: 'european-paper-wasp', mm: 16, group: 'wasp', eats: 'caterpillars',
    stages: [
      s('adult', 'wasps hunting caterpillars', '04-20', '10-20', 'air', 'worked'),
    ],
    note: 'It came from Europe, nests on buildings nearby, and takes small monarch caterpillars.',
    sources: ['polistes'],
  },
  {
    id: 'grasshopper', name: 'Differential grasshopper', latin: 'Melanoplus differentialis', exo: 'melanoplus-differentialis', mm: 38, group: 'hopper', eats: 'anything',
    stages: [
      s('egg', 'egg pods in the soil, all winter', '08-20', '06-10', 'soil', 'source'),
      s('young', 'young on tall plants', '06-01', '08-27', 'high', 'worked'),
      s('adult', 'adults on tall plants, strong fliers', '08-01', '11-05', 'air', 'photos', 351),
    ],
    note: 'The young cannot fly. In Swiss hay meadows about a quarter of all grasshoppers were left after mowing, more where a strip stood uncut.',
    sources: ['photos', 'mdcHopper', 'humbert'],
  },
  {
    id: 'firefly', name: 'Big dipper firefly', latin: 'Photinus pyralis', exo: 'photinus-pyralis', mm: 13, group: 'beetle', eats: 'worms',
    stages: [
      s('egg', 'eggs in damp soil', '06-20', '08-31', 'soil', 'source'),
      s('young', 'larvae in the soil, hunting worms', '07-10', '06-05', 'soil', 'source'),
      s('pupa', 'pupa in a cell of earth', '05-10', '06-30', 'soil', 'source'),
      s('adult', 'fireflies, at dusk', '06-08', '08-15', 'air', 'photos', 499),
    ],
    note: 'The larvae live in the soil for most of a year or longer. By day the adults hide in the grass.',
    sources: ['photos', 'xerces'],
  },
];
