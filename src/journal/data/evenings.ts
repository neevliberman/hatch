// Three evenings when a weather radar saw mayflies rise off the water. They are the night side of the map: turn the day to night and
// they glow; open one and the label, the season line and the arrow go on meaning what they always mean, with the line now one evening
// long. The files are the forecast page's own (public/radar/, written by pipeline/radar/build_radar.py; the evidence for each evening
// is in the README there).
import { fileUrl } from '../../core/files.ts';
import { MONTHS } from '../rules/season.ts';
import { clamp, lerp } from '../rules/maths.ts';

export interface Evening {
  /** its folder in public/radar/, and its name in a link */
  id: string;
  /** the hatch itself, by hand where the echo is thickest: not the radar */
  at: readonly [lng: number, lat: number];
  near: string;
  year: number;
  /** hours from UTC that evening */
  offset: number;
  say: string;
  /** which weather radar */
  site: string;
  /** where its numbers have been counted since (Stepanian et al. 2020) */
  fewer: string;
}
export const EVENINGS: readonly Evening[] = [
  {
    id: 'karx-2014-07-20', at: [-91.25, 43.72], near: 'La Crosse, WI', year: 2014, offset: -5, site: 'La Crosse',
    say: 'Mayflies rising off the Mississippi.', fewer: 'the upper Mississippi, down 52% from 2012 to 2019',
  },
  {
    id: 'kdvn-2012-06-23', at: [-90.35, 41.7], near: 'Davenport, IA', year: 2012, offset: -5, site: 'Davenport',
    say: 'A cloud along the river fits mayflies. The rest may be storms.', fewer: 'the upper Mississippi, down 52% from 2012 to 2019',
  },
  {
    id: 'kcle-2019-06-26', at: [-82.94, 41.51], near: 'Port Clinton, OH', year: 2019, offset: -4, site: 'Cleveland',
    say: 'Mayflies rising off Lake Erie.', fewer: 'western Lake Erie, down 84% from 2015 to 2019',
  },
];

/** One evening's sweeps, as the radar made them: a wheel of `rays` spokes, north first and clockwise, each with `gates` steps outwards. */
export interface Sweeps {
  lat: number;
  lng: number;
  rays: number;
  gates: number;
  /** kilometers: the first step's distance, and a step's length */
  first: number;
  step: number;
  /** the sweep to begin at: a little before the hatch */
  start: number;
  /** when each was made, ms */
  times: number[];
  /** 4 bits a step, two to a byte, the first one high */
  frames: Uint8Array[];
  /** how much each saw, against the most */
  amounts: number[];
}
interface RadarMeta {
  lat: number;
  lon: number;
  times: string[];
  start: number;
  polar: { rays: number; gates: number; gate_m: number; first_m: number };
}

export function readSweeps(meta: RadarMeta, bytes: Uint8Array): Sweeps {
  const { rays, gates } = meta.polar;
  const size = (rays * gates) / 2;
  if (bytes.length !== size * meta.times.length) throw new Error('radar file cut short');
  const frames = meta.times.map((_, k) => bytes.subarray(k * size, (k + 1) * size));
  const sums = frames.map((f) => f.reduce((t, b) => t + (b >> 4) + (b & 15), 0));
  const most = Math.max(...sums, 1);
  return {
    lat: meta.lat, lng: meta.lon, rays, gates, first: meta.polar.first_m / 1000, step: meta.polar.gate_m / 1000, start: meta.start,
    times: meta.times.map((t) => Date.parse(t)), frames, amounts: sums.map((v) => v / most),
  };
}

/** Old browsers cannot unpack them (Safari before 16.4): their night map simply has no glows. */
export const canReplay = () => typeof DecompressionStream === 'function';
export async function fetchEvening(id: string): Promise<Sweeps> {
  const get = async (name: string) => {
    const r = await fetch(fileUrl(`radar/${id}/${name}`));
    if (!r.ok) throw new Error(`${id}/${name}: ${r.status}`);
    return r;
  };
  const [meta, packed] = await Promise.all([get('meta.json').then((r) => r.json() as Promise<RadarMeta>), get('frames.bin.gz').then((r) => r.arrayBuffer())]);
  const zipped = new Uint8Array(packed);
  // some servers send a .gz file already unpacked
  if (zipped[0] !== 0x1f || zipped[1] !== 0x8b) return readSweeps(meta, zipped);
  const open = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
  return readSweeps(meta, new Uint8Array(await new Response(open).arrayBuffer()));
}

/** The moment at sweep `k`, which may lie between two, by the clocks there. */
const localTime = (e: Evening, s: Sweeps, k: number): Date => {
  const at = clamp(k, 0, s.times.length - 1);
  const i = Math.min(s.times.length - 2, Math.floor(at));
  return new Date(lerp(s.times[i]!, s.times[i + 1]!, at - i) + e.offset * 36e5);
};
const hour = (h: number) => h % 12 || 12;
/** "Jul 20, 2014, 9:05 pm", to the nearest five minutes. */
export function clockOf(e: Evening, s: Sweeps, k: number): string {
  const t = new Date(Math.round(localTime(e, s, k).getTime() / 3e5) * 3e5);
  const h = t.getUTCHours();
  return `${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}, ${t.getUTCFullYear()}, ${hour(h)}:${String(t.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
/** The full hours of an evening: which hour, and at what sweep. */
export function hoursOf(e: Evening, s: Sweeps): [hour: number, k: number][] {
  const out: [number, number][] = [];
  for (let k = 1; k < s.times.length; k++) {
    const [a, b] = [localTime(e, s, k - 1).getTime(), localTime(e, s, k).getTime()];
    const full = Math.ceil((a + 1) / 36e5) * 36e5;
    if (full <= b) out.push([hour(new Date(full).getUTCHours()), k - 1 + (full - a) / (b - a)]);
  }
  return out;
}
