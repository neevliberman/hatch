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
  /** as it spends the night; asked for on the same plant, it changes over four seconds */
  asleep?: boolean;
}
export interface Exo {
  perch(site: Site | null): Promise<void>;
  /** shiver, bask or flash (act.js); true if it began. What its kind does not do, it does not begin. */
  act(what: string, how: object): Promise<boolean>;
  /** how it sits there; `n`: the way its feet push it off, which is where its shut wings point */
  readonly site: { on: string; n: readonly number[] } | null;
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
    /** how far it has been turned from the way it rests: a quaternion */
    readonly q: readonly [number, number, number, number];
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
