// What Hatch uses of Exo (exo.js, copied in by scripts/take-exo.mjs).
export interface ExoEntry {
  species: string;
  /** photos per day of the year, [0..365] */
  per: number[];
  day: number;
  last: number;
  year: number;
  place: string;
  screen: { x: number; y: number; length: number };
}
export interface Exo {
  ready: Promise<unknown>;
  load(species: string): Promise<unknown>;
  /** done once the first picture is drawn; false when someone left before that */
  enter(e: ExoEntry): Promise<unknown>;
  leave(): void;
  stop(): void;
  close(): void;
  S: { leaving?: boolean };
}
export function mount(options: {
  canvas: HTMLCanvasElement;
  root: ShadowRoot;
  embedded: boolean;
  url(path: string): string;
  manual?: boolean;
  onLeave(day: number): void;
}): Exo;
