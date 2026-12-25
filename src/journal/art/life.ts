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
  /** The stage, then one useful fact. 66 characters at most. */
  say: string;
}

export const FIRST_DAY = 60;
export const LAST_DAY = 424;

export const LIFE = {
  // Two rounds are drawn out of three or so: the first egg of the year, and the round that will fly to Mexico.
  Monarch: [
    { from: 60, stage: 'away', say: 'In Mexico until late March.' },
    { from: 84, stage: 'away', say: 'Breeding in Texas and the South.' },
    { from: 132, stage: 'adult', say: 'Back from the South. A child or grandchild of last fall’s.' },
    { from: 142, stage: 'egg', say: 'Egg, under a milkweed leaf.' },
    { from: 146, stage: 'young1', say: 'Newly hatched, on milkweed.' },
    { from: 152, stage: 'young2', say: 'Caterpillar, on milkweed for about two weeks.' },
    { from: 158, stage: 'hang', say: 'Hanging in a J, about a day before the chrysalis.' },
    { from: 160, stage: 'pupa', say: 'Chrysalis, for about 11 days.' },
    { from: 171, stage: 'emerging', say: 'Emerging. The wings take a few hours to dry.' },
    { from: 173, stage: 'adult', say: 'Adult. Summer adults live 2 to 5 weeks.' },
    { from: 194, stage: 'adult', say: 'Adult, laying eggs on milkweed.' },
    { from: 219, stage: 'egg', say: 'Egg. This one will fly to Mexico.' },
    { from: 223, stage: 'young1', say: 'Newly hatched, on milkweed.' },
    { from: 229, stage: 'young2', say: 'Caterpillar. Milkweed makes it taste bad to birds.' },
    { from: 235, stage: 'hang', say: 'Hanging in a J, about a day before the chrysalis.' },
    { from: 237, stage: 'pupa', say: 'Chrysalis, for about 12 days.' },
    { from: 249, stage: 'emerging', say: 'Emerging. Fall adults can live 8 months.' },
    { from: 251, stage: 'adult', say: 'Adult, feeding on nectar and flying south.' },
    { from: 280, stage: 'away', say: 'On its way to Mexico.' },
    { from: 320, stage: 'away', say: 'In Mexico, in the fir forests.' },
  ],
  'Black Swallowtail': [
    { from: 60, stage: 'winter', say: 'Chrysalis on a dry stem.' },
    { from: 134, stage: 'emerging', say: 'Emerging after about 8 months.' },
    { from: 137, stage: 'adult', say: 'Adult, first brood. Lays on dill, parsley and wild carrot.' },
    { from: 151, stage: 'egg', say: 'Egg, on dill.' },
    { from: 157, stage: 'young1', say: 'Young caterpillar. It looks like a bird dropping.' },
    { from: 168, stage: 'young2', say: 'Caterpillar. Two orange horns come out if it is bothered.' },
    { from: 180, stage: 'pupa', say: 'Chrysalis, for about 2 weeks.' },
    { from: 195, stage: 'emerging', say: 'Emerging, second brood.' },
    { from: 198, stage: 'adult', say: 'Adult, second brood. The most common time to see one.' },
    { from: 214, stage: 'egg', say: 'Egg, on parsley or dill.' },
    { from: 219, stage: 'young1', say: 'Young caterpillar. It looks like a bird dropping.' },
    { from: 229, stage: 'young2', say: 'Caterpillar, on parsley, dill or wild carrot.' },
    { from: 243, stage: 'pupabrown', say: 'Chrysalis. This one lasts until May.' },
    { from: 335, stage: 'winter', say: 'Chrysalis on a dry stem.' },
  ],
  'Tiger Swallowtail': [
    { from: 60, stage: 'winter', say: 'Chrysalis on a trunk or among fallen leaves.' },
    { from: 137, stage: 'emerging', say: 'Emerging in mid-May.' },
    { from: 140, stage: 'adult', say: 'Adult, first brood. Usually high in the trees.' },
    { from: 158, stage: 'egg', say: 'Egg, on a wild cherry leaf.' },
    { from: 167, stage: 'young1', say: 'Young caterpillar. It looks like a bird dropping.' },
    { from: 183, stage: 'young2', say: 'Caterpillar. The eyes are only markings.' },
    { from: 200, stage: 'pupa', say: 'Chrysalis, for about 2 weeks.' },
    { from: 217, stage: 'emerging', say: 'Emerging, second brood.' },
    { from: 220, stage: 'adult', say: 'Adult, often on joe-pye weed and thistles.' },
    { from: 232, stage: 'egg', say: 'Egg, high in a cherry or ash.' },
    { from: 240, stage: 'young1', say: 'Young caterpillar. It looks like a bird dropping.' },
    { from: 256, stage: 'young2', say: 'Caterpillar, on a leaf it has curled with silk.' },
    { from: 276, stage: 'pupa', say: 'Chrysalis, low on a trunk or in the leaves, until May.' },
    { from: 335, stage: 'winter', say: 'Chrysalis, low on a trunk or in the leaves.' },
  ],
  // One brood a year here. It lives almost a full year as an adult, so most of this list is one animal.
  'Mourning Cloak': [
    { from: 60, stage: 'winter', say: 'Adult, asleep behind loose bark.' },
    { from: 77, stage: 'adult', say: 'Adult. Feeds on tree sap before the flowers open.' },
    { from: 114, stage: 'egg', say: 'Eggs, in a ring around a willow twig.' },
    { from: 128, stage: 'young1', say: 'Newly hatched. The whole group feeds together.' },
    { from: 144, stage: 'young2', say: 'Caterpillar, with black spines and red spots.' },
    { from: 159, stage: 'pupa', say: 'Chrysalis. It twitches if touched.' },
    { from: 171, stage: 'emerging', say: 'Emerging in late June.' },
    { from: 174, stage: 'adult', say: 'Adult. It rests through the summer heat.' },
    { from: 255, stage: 'adult', say: 'Adult, feeding on sap and fallen fruit.' },
    { from: 305, stage: 'winter', say: 'Adult, asleep behind loose bark. It can live until May.' },
  ],
  Viceroy: [
    { from: 60, stage: 'winter', say: 'Small caterpillar in a rolled leaf on a twig.' },
    { from: 121, stage: 'young1', say: 'Awake, eating willow catkins and new leaves.' },
    { from: 136, stage: 'young2', say: 'Caterpillar, on willow. It looks like a bird dropping.' },
    { from: 151, stage: 'pupa', say: 'Chrysalis, for about 10 days.' },
    { from: 161, stage: 'emerging', say: 'Emerging. The adult looks like a monarch.' },
    { from: 164, stage: 'adult', say: 'Adult, usually near willows.' },
    { from: 178, stage: 'egg', say: 'Egg, at the tip of a willow leaf.' },
    { from: 184, stage: 'young1', say: 'Newly hatched, on willow.' },
    { from: 195, stage: 'young2', say: 'Caterpillar, on willow.' },
    { from: 206, stage: 'pupa', say: 'Chrysalis, for about 10 days.' },
    { from: 216, stage: 'emerging', say: 'Emerging, last brood of the year.' },
    { from: 219, stage: 'adult', say: 'Adult, laying eggs on willow.' },
    { from: 232, stage: 'egg', say: 'Egg, at the tip of a willow leaf.' },
    { from: 238, stage: 'young1', say: 'Young caterpillar. It stops growing for winter.' },
    { from: 255, stage: 'bed', say: 'Rolling a leaf to spend the winter in.' },
    { from: 325, stage: 'winter', say: 'Small caterpillar in a rolled leaf on a twig.' },
  ],
  'Cabbage White': [
    { from: 60, stage: 'winter', say: 'Chrysalis on a stem, fence or wall.' },
    { from: 112, stage: 'emerging', say: 'Emerging in late April.' },
    { from: 115, stage: 'adult', say: 'Adult, one of the first butterflies of spring.' },
    { from: 129, stage: 'egg', say: 'Egg, on a cabbage leaf.' },
    { from: 135, stage: 'young1', say: 'Newly hatched, on cabbage.' },
    { from: 145, stage: 'young2', say: 'Caterpillar, on cabbage.' },
    { from: 156, stage: 'pupa', say: 'Chrysalis, for about 10 days.' },
    { from: 166, stage: 'emerging', say: 'Emerging.' },
    { from: 168, stage: 'adult', say: 'Adult, second brood.' },
    { from: 200, stage: 'adult', say: 'Adult. Several broods overlap in summer.' },
    { from: 246, stage: 'egg', say: 'Egg, on a cabbage leaf.' },
    { from: 252, stage: 'young1', say: 'Newly hatched, on cabbage.' },
    { from: 266, stage: 'young2', say: 'Caterpillar, on cabbage or kale.' },
    { from: 283, stage: 'pupa', say: 'Chrysalis. This one lasts until April.' },
    { from: 335, stage: 'winter', say: 'Chrysalis on a stem, fence or wall.' },
  ],
  'Cecropia Moth': [
    { from: 60, stage: 'winter', say: 'Cocoon along a bare twig.' },
    { from: 147, stage: 'emerging', say: 'Emerging, usually in the morning.' },
    { from: 150, stage: 'adult', say: 'Adult. It cannot eat, and lives about 2 weeks.' },
    { from: 161, stage: 'egg', say: 'Eggs, on a cherry leaf.' },
    { from: 173, stage: 'young1', say: 'Newly hatched. Black at first.' },
    { from: 186, stage: 'young2', say: 'Caterpillar, now yellow.' },
    { from: 205, stage: 'young3', say: 'Caterpillar, up to 4 inches long.' },
    { from: 236, stage: 'cocoon', say: 'Spinning its cocoon.' },
    { from: 310, stage: 'winter', say: 'Cocoon along a bare twig.' },
  ],
  // One brood is the rule in Wisconsin; Chicago's latitude sometimes gets a small second one.
  'Luna Moth': [
    { from: 60, stage: 'winter', say: 'Cocoon in a fallen leaf, on the ground.' },
    { from: 150, stage: 'emerging', say: 'Emerging. It cuts its way out of the cocoon.' },
    { from: 153, stage: 'adult', say: 'Adult. It cannot eat, and lives about a week.' },
    { from: 163, stage: 'egg', say: 'Eggs, on a birch leaf.' },
    { from: 174, stage: 'young1', say: 'Newly hatched, on birch.' },
    { from: 192, stage: 'young2', say: 'Caterpillar, on birch, hickory or walnut.' },
    { from: 219, stage: 'cocoon', say: 'Spinning a cocoon in a leaf.' },
    { from: 325, stage: 'winter', say: 'Cocoon in a fallen leaf, on the ground.' },
  ],
  'Isabella Tiger Moth': [
    { from: 60, stage: 'winter', say: 'Caterpillar under a log or leaves. It survives freezing.' },
    { from: 85, stage: 'young2', say: 'Awake, eating the first green leaves.' },
    { from: 125, stage: 'cocoon', say: 'Cocoon, made partly of its own hairs.' },
    { from: 150, stage: 'adult', say: 'Adult. The woolly bear’s moth.' },
    { from: 163, stage: 'egg', say: 'Eggs, laid in a patch.' },
    { from: 173, stage: 'young1', say: 'Newly hatched.' },
    { from: 192, stage: 'young2', say: 'Caterpillar, eating dandelion and plantain.' },
    { from: 209, stage: 'cocoon', say: 'Cocoon, for 2 to 3 weeks.' },
    { from: 226, stage: 'adult', say: 'Adult, second brood. Look near porch lights.' },
    { from: 238, stage: 'egg', say: 'Eggs, laid in a patch.' },
    { from: 247, stage: 'young1', say: 'Young caterpillar.' },
    { from: 267, stage: 'young2', say: 'Caterpillar, looking for a place to spend winter.' },
    { from: 320, stage: 'winter', say: 'Caterpillar under leaves. Its stripe does not predict winter.' },
  ],
  // The line here runs from a queen to her daughter: she founds, the daughter carries on.
  'Common Eastern Bumble Bee': [
    { from: 60, stage: 'winter', say: 'A young queen, alone in the soil.' },
    { from: 114, stage: 'adult', say: 'The queen, looking for a nest site near the ground.' },
    { from: 129, stage: 'egg', say: 'The queen, warming her first eggs.' },
    { from: 135, stage: 'young1', say: 'Grubs, fed by the queen.' },
    { from: 144, stage: 'pupa', say: 'Pupae in silk cocoons.' },
    { from: 152, stage: 'nest', say: 'The first workers are out. The queen stays in the nest.' },
    { from: 176, stage: 'adult', say: 'Worker. All are daughters of one queen.' },
    { from: 206, stage: 'colony', say: 'A full nest, with hundreds of bees.' },
    { from: 238, stage: 'adult', say: 'New queens and males leave to mate.' },
    { from: 292, stage: 'winter', say: 'The new queen digs in. The rest of the nest dies.' },
  ],
  'Common Whitetail': [
    { from: 60, stage: 'winter', say: 'Nymph in the mud of a pond.' },
    { from: 88, stage: 'young2', say: 'Nymph, hunting in the pond.' },
    { from: 143, stage: 'emerging', say: 'Emerging on a reed, usually early in the day.' },
    { from: 148, stage: 'adult', say: 'Adult. Only mature males are white.' },
    { from: 182, stage: 'egg', say: 'Laying eggs on the water.' },
    { from: 192, stage: 'young1', say: 'Newly hatched, in the pond.' },
    { from: 222, stage: 'young2', say: 'Nymph, growing in the mud.' },
    { from: 345, stage: 'winter', say: 'Nymph, in the mud under the ice.' },
  ],
  'Asian Lady Beetle': [
    { from: 60, stage: 'winter', say: 'Adults in groups, in walls and window frames.' },
    { from: 92, stage: 'adult', say: 'Adult, leaving the house to find aphids.' },
    { from: 129, stage: 'egg', say: 'About 20 eggs, laid near aphids.' },
    { from: 133, stage: 'young1', say: 'Newly hatched larva, eating aphids.' },
    { from: 139, stage: 'young2', say: 'Larva, eating aphids.' },
    { from: 148, stage: 'pupa', say: 'Pupa on a leaf, for 5 or 6 days.' },
    { from: 154, stage: 'emerging', say: 'Emerging. The spots appear within hours.' },
    { from: 156, stage: 'adult', say: 'Adult. Egg to adult takes about a month.' },
    { from: 215, stage: 'egg', say: 'Eggs, laid near aphids.' },
    { from: 219, stage: 'young1', say: 'Newly hatched larva.' },
    { from: 225, stage: 'young2', say: 'Larva, eating aphids and sometimes other lady beetles.' },
    { from: 235, stage: 'pupa', say: 'Pupa on a leaf, for 5 or 6 days.' },
    { from: 241, stage: 'emerging', say: 'Emerging. The color comes in within hours.' },
    { from: 243, stage: 'adult', say: 'Adult, eating aphids and ripe fruit.' },
    { from: 278, stage: 'adult', say: 'Adults, gathering on sunny walls.' },
    { from: 306, stage: 'winter', say: 'Adults in groups, indoors or in a wall.' },
  ],
  // Its first year or two are spent underground; this is the line from one summer's egg to the next.
  'Big Dipper Firefly': [
    { from: 60, stage: 'winter', say: 'Larva in the soil.' },
    { from: 98, stage: 'young2', say: 'Larva, hunting worms and snails. It glows.' },
    { from: 144, stage: 'pupa', say: 'Pupa in the soil.' },
    { from: 158, stage: 'adult', say: 'Adult. The male flashes in a J shape at dusk.' },
    { from: 190, stage: 'egg', say: 'Eggs, in damp soil. They hatch in about 3 weeks.' },
    { from: 212, stage: 'young1', say: 'Newly hatched larva. It already glows.' },
    { from: 252, stage: 'young2', say: 'Larva. It can take 2 years to grow up.' },
    { from: 325, stage: 'winter', say: 'Larva, deeper in the soil.' },
  ],
  'Chinese Mantis': [
    { from: 60, stage: 'winter', say: 'A foam case of 100 or more eggs.' },
    { from: 92, stage: 'egg', say: 'Egg case. It hatches after weeks of warm weather.' },
    { from: 141, stage: 'emerging', say: 'Hatching, all within a few hours.' },
    { from: 145, stage: 'young1', say: 'Newly hatched, the size of an ant.' },
    { from: 183, stage: 'young2', say: 'Half-grown nymph, without wings yet.' },
    { from: 224, stage: 'adult', say: 'Adult. It catches bees and butterflies.' },
    { from: 270, stage: 'laying', say: 'Laying eggs in a case of foam.' },
    { from: 292, stage: 'egg', say: 'Egg case. The adults die in the first hard frosts.' },
    { from: 335, stage: 'winter', say: 'A foam case of 100 or more eggs.' },
  ],
  'Common True Katydid': [
    { from: 60, stage: 'winter', say: 'Eggs, in the bark of a tree.' },
    { from: 92, stage: 'egg', say: 'Eggs. They hatch when the leaves are out.' },
    { from: 142, stage: 'young1', say: 'Newly hatched nymph.' },
    { from: 174, stage: 'young2', say: 'Nearly grown nymph, high in an oak.' },
    { from: 203, stage: 'adult', say: 'Adult. Calls at night from the treetops.' },
    { from: 250, stage: 'adult', say: 'Laying eggs in bark. The calls slow as nights cool.' },
    { from: 288, stage: 'egg', say: 'Eggs. The adults have died.' },
    { from: 335, stage: 'winter', say: 'Eggs, in the bark of a tree.' },
  ],
  // We join it for its last spring below ground.
  'Scissor Grinder Cicada': [
    { from: 60, stage: 'winter', say: 'Nymph on a tree root.' },
    { from: 95, stage: 'young2', say: 'Nymph, in its last spring underground.' },
    { from: 190, stage: 'emerging', say: 'Emerging on a trunk after dark.' },
    { from: 196, stage: 'adult', say: 'Adult. Calls mostly toward evening.' },
    { from: 232, stage: 'egg', say: 'Eggs, in slits in a twig.' },
    { from: 276, stage: 'young1', say: 'Newly hatched. It drops to the ground and digs in.' },
    { from: 325, stage: 'winter', say: 'Nymph on a tree root, for several years.' },
  ],
} satisfies Record<string, readonly Moment[]>;

/** A species whose year is known. Names are those of species.ts. */
export type LifeName = keyof typeof LIFE;

export const hasLife = (name: string): name is LifeName => Object.hasOwn(LIFE, name);

/** What a species is doing on a day (an earlier one than 60 counts as next year), with its place in the list. Null for
 *  a species whose year is not known. */
/** `here`: photographed nearby these days. A photo knows better than the calendar, so it is not away then. */
export function lifeAt(name: string, day: number, here = false): (Moment & { index: number }) | null {
  if (!hasLife(name)) return null;
  const moments: readonly Moment[] = LIFE[name];
  const date = day < FIRST_DAY ? day + 365 : day;
  let index = Math.max(0, moments.filter((moment) => moment.from <= date).length - 1);
  if (here && moments[index]!.stage === 'away') {
    const ends = (k: number) => moments[k + 1]?.from ?? Infinity;
    const far = (k: number) => (k > index ? moments[k]!.from - date : date - ends(k));
    index = moments.map((_, k) => k).filter((k) => moments[k]!.stage !== 'away').sort((a, b) => far(a) - far(b))[0] ?? index;
  }
  return { ...moments[index]!, index };
}
