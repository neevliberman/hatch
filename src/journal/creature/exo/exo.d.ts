// What Hatch uses of Exo (exo.js, copied in by scripts/take-exo.mjs).
/** Where the animal is on the screen, how long it is drawn, and how far from its middle a tap still counts: pixels. */
export interface Resting {
  x: number;
  y: number;
  length: number;
  reach: number;
  /** 0-1: how far it wanders, 1 as a monarch does */
  sway?: number;
  /** pixels: how far from its place one that walks may go */
  roam?: number;
}
/** What it sits on while no finger calls it (settle.js). The page draws it. */
export interface Site {
  on: 'flower' | 'leaf' | 'stem' | 'bark' | 'ground';
  /** which way the stem or midrib points, degrees clockwise from straight up */
  dir?: number;
  /** half the thickness of a stem, pixels */
  wide?: number;
  /** the plant, if it has a body: another one is another place to go */
  kind?: string;
  /** finds its feet a place on that plant; asked once, when it is told to go there */
  fit?(s: Standing): Partial<Site>;
  /** what `fit` answers: how much steeper than usual it has to stand (a quaternion), half the thickness of a stem in millimetres, or
   *  how far a foot there has to go to touch the plant (millimetres, seen from where you started) */
  tip?: readonly number[];
  fat?: number;
  hold?(v: readonly number[], site: Standing): readonly number[];
  /** as it spends the night; asked for on the same plant, it changes over four seconds */
  asleep?: boolean;
}
/** How it stands: a quaternion, the way its back points, and how high its body is over its feet, mm. */
export interface Standing {
  on: string;
  q: readonly number[];
  n: readonly number[];
  low: number;
  /** its wings: `flap`, how high, 0 level */
  rest?: { flap: readonly number[] };
}
/** The space it is drawn in: the canvas, pixels of it to one of the page's, where its seat is on the page, pixels to a millimetre there, how far
 *  the reader's eye is in millimetres, how far one has walked round it, and how awake and how settled it is, 0-1. */
export interface Space {
  gl: WebGL2RenderingContext;
  w: number;
  h: number;
  px: number;
  x: number;
  y: number;
  mm: number;
  zoom: number;
  eye: number;
  q: readonly number[];
  site: Standing | null;
  life: number;
  sits: number;
  /** from that space to the picture's, by columns */
  cam: ArrayLike<number>;
  /** where the insect's body is */
  mid: readonly number[];
  /** draws the insect alone into whatever is bound, through another camera, its own place changed by `move`: for its shadow, and to find it */
  cast(cam: Float32Array, move?: (place: Float32Array) => Float32Array): void;
}
export interface Exo {
  /** draws what it sits on behind and among its legs; `key`: all that depends on */
  set scenery(it: { key(v: Space): string; draw(v: Space): void; over?(v: Space): void; focus?(v: Space, wide: number, tall: number): readonly number[] | null } | null);
  /** how far one has walked round it: a quaternion */
  readonly round: readonly [number, number, number, number];
  perch(site: Site | null): Promise<void>;
  /** shiver, bask or flash (act.js); true if it began. What its kind does not do, it does not begin. */
  act(what: string, how: object): Promise<boolean>;
  /** how it sits there; `n`: the way its feet push it off, which is where its shut wings point */
  readonly site: Standing | null;
  /** done once the first picture is drawn; false when another was asked for before that */
  enter(e: { species: string; seen: boolean; screen: Resting }): Promise<unknown>;
  place(at: Resting): void;
  draw(): void;
  /** fold flat, as the meadow draws it; `flat` says when it has */
  leave(): void;
  flat(): boolean;
  /** go to this zoom, about a point on the screen (its middle, if none) */
  closer(x?: number, y?: number, zoom?: number): void;
  /** compile the shaders */
  warm(): void;
  /** stop drawing, but keep it in hand */
  sleep(): void;
  close(): void;
  readonly S: {
    /** photographed: ink and colour, and alive */
    seen: boolean;
    /** 1: at rest over its drawing */
    readonly Z: number;
    /** 1: awake, 0: lying flat as it is drawn */
    readonly life: number;
    /** 1: settled on its perch, 0: in the air */
    readonly perch: number;
    /** how far its middle has been moved, pixels */
    readonly o: number[];
    readonly goal: { z: number } | null;
    spin: number[];
    /** what it has asked for, and got: a turn, a finger held still, a closer look */
    readonly done: { turn?: boolean };
  };
}
export function mount(options: {
  canvas: HTMLCanvasElement;
  root: ShadowRoot;
  embedded: boolean;
  /** drawn over a page that stays in view */
  over: boolean;
  hover: boolean;
  url(path: string): string;
  /** a wheel turned outwards */
  onLeave(): void;
  /** two fingers closing past its resting size: how far, about where, and whether they have let go */
  onOut(share: number, x: number, y: number, done?: boolean): void;
  /** a tap beside it */
  onTap(x: number, y: number): void;
}): Exo | null;
