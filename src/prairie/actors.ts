// Which picture stands for which stage of which insect, and how large it is drawn: larger than life, the small ones most.
import insects from './insects.json';
import type { Kind, Stage } from './cast.ts';

/** cm on the page for something this many mm long. A monarch is drawn twice as large as life, a bumble bee 5 times, a leafhopper 10 times. */
export const enlarged = (mm: number): number => 2.2 * mm ** 0.48;

type Shot = readonly number[];
const SHOTS = insects.at as Record<string, Shot>;
export interface Picture {
  sheet: 'insects' | 'young';
  name: string;
  /** cm across for a young one; for a grown one, cm a pixel */
  size: number;
  /** hangs from its top, stands on its foot, or lies along what it is on */
  held: 'foot' | 'top' | 'along';
}
const young = (name: string, mm: number, held: Picture['held'] = 'along'): Picture => ({ sheet: 'young', name: `${name}-0`, size: enlarged(mm), held });

const YOUNG: Record<string, Picture> = {
  'monarch egg': young('monarch_egg', 1.2, 'foot'), 'monarch young': young('monarch_young', 45), 'monarch pupa': young('monarch_pupa', 48, 'top'),
  'swallowtail egg': young('swallowtail_egg', 1, 'foot'), 'swallowtail young': young('swallowtail_young', 40), 'swallowtail pupa': young('swallowtail_pupa', 22, 'top'),
  'viceroy egg': young('some_eggs', 1, 'foot'), 'viceroy young': young('viceroy_young', 28), 'viceroy pupa': young('viceroy_pupa', 48, 'top'),
  'woodnymph egg': young('some_eggs', 1, 'foot'), 'woodnymph young': young('woodnymph_young', 30), 'woodnymph pupa': young('brown_pupa', 6, 'top'),
  'peck egg': young('some_eggs', 1, 'foot'), 'peck young': young('peck_young', 22), 'peck pupa': young('peck_young', 18),
  'tailedblue egg': young('some_eggs', 0.8, 'foot'), 'tailedblue young': young('tailedblue_young', 10), 'tailedblue pupa': young('brown_pupa', 3, 'foot'),
  'crescent egg': young('many_eggs', 3, 'foot'), 'crescent young': young('crescent_young', 22), 'crescent pupa': young('brown_pupa', 4, 'top'),
  'fritillary egg': young('some_eggs', 1, 'foot'), 'fritillary young': young('fritillary_young', 34), 'fritillary pupa': young('brown_pupa', 6, 'top'),
  'tussock egg': young('many_eggs', 6, 'foot'), 'tussock young': young('tussock_young', 33), 'tussock pupa': young('cocoon', 24, 'foot'),
  'cycnia egg': young('many_eggs', 5, 'foot'), 'cycnia young': young('cycnia_young', 32), 'cycnia pupa': young('cocoon', 22, 'foot'),
  'isabella young': young('isabella_young', 45), 'isabella pupa': young('cocoon2', 30, 'foot'),
  'borer egg': young('some_eggs', 0.8, 'foot'), 'borer young': young('borer_young', 38), 'borer pupa': young('brown_pupa', 8, 'foot'), 'borer adult': young('borer_adult', 30, 'foot'),
  'leafhopper egg': young('some_eggs', 0.5, 'foot'), 'leafhopper young': young('leafhopper_adult', 2.5), 'leafhopper adult': young('leafhopper_adult', 4),
  'digger young': young('wasp_young', 20, 'foot'), 'cicadakiller young': young('wasp_young', 30, 'foot'),
  'grasshopper egg': young('egg_pod', 3, 'foot'), 'grasshopper young': young('grasshopper_young', 20, 'foot'),
  'firefly egg': young('many_eggs', 2, 'foot'), 'firefly young': young('firefly_young', 15), 'firefly pupa': young('firefly_young', 13),
  'brownbelted nest': young('thatch', 150, 'foot'), 'impatiens nest': young('pots', 150, 'foot'),
};
const FEW = { cicada: young('cicada', 45, 'foot'), katydid: young('katydid', 40, 'foot') };
/** Eggs above the ground are drawn larger still, or a ring around them would seem to hold nothing. */
const grown = (pic: Picture | undefined, stage: Stage): Picture | null => (pic ? (stage.form === 'egg' && stage.place !== 'soil' ? { ...pic, size: pic.size * 1.9 } : pic) : null);
export const picture = (kind: Kind, stage: Stage): Picture | null => (kind.exo && stage.form === 'adult' ? { sheet: 'insects', name: kind.id, size: enlarged(kind.mm) / kind.mm, held: 'foot' } : grown(YOUNG[`${kind.id} ${stage.form}`], stage));
export const prey = (which: 'cicada' | 'katydid'): Picture => FEW[which];
/** [x, y, w, h] in its sheet, the body's middle in it, and pixels a millimetre */
export const shot = (id: string, pose: string): Shot => SHOTS[`${id}-${pose}`]!;
