// The weather a meadow really had, hour by hour: Open-Meteo's archive (ERA5 and its newer kin, CC BY 4.0). It is asked for only once the visitor
// has chosen an hour, a month at a time, and for a place rounded to a quarter of a degree, some fifteen miles.
import { zone } from '../rules/hour.ts';
import { latOf, lngOf, type Point } from '../rules/space.ts';
import { clamp, lerp } from '../rules/maths.ts';

export interface Air {
  /** Fahrenheit */
  warm: number;
  /** millimeters an hour */
  rain: number;
  /** 0-1 */
  cloud: number;
  /** miles an hour */
  wind: number;
}
interface Month {
  time: number[];
  temperature_2m: (number | null)[];
  precipitation: (number | null)[];
  cloud_cover: (number | null)[];
  wind_speed_10m: (number | null)[];
}
const ARCHIVE = 'https://archive-api.open-meteo.com/v1/archive';
const HOUR = 36e5;
const AGAIN = 3e4; // ms, before a month that did not come may be asked for again
const quarter = (degrees: number) => Math.round(degrees * 4) / 4;

export class Weather {
  private readonly year: number;
  private readonly came: () => void;
  private readonly have = new Map<string, Month | null>();

  constructor(year: number, came: () => void) {
    this.year = year;
    this.came = came;
  }

  /** What it was like; null while it is not known, or never will be. */
  at(spot: Point, day: number, hour: number): Air | null {
    const t = Date.UTC(this.year, 0, Math.round(day)) + (hour - zone(day, spot)) * HOUR;
    const month = new Date(t).toISOString().slice(0, 7);
    const m = this.month(quarter(latOf(spot.z)), quarter(lngOf(spot.x)), month);
    if (!m) return null;
    if (t > m.time.at(-1)! * 1000 + HOUR) return null; // the month is not over
    const at = clamp((t - m.time[0]! * 1000) / HOUR, 0, m.time.length - 1.001);
    const k = Math.floor(at);
    const of = (row: (number | null)[]) => {
      const [a, b] = [row[k], row[k + 1]];
      return a === null || a === undefined || b === null || b === undefined ? NaN : lerp(a, b, at - k);
    };
    const air = { warm: of(m.temperature_2m), rain: of(m.precipitation), cloud: of(m.cloud_cover) / 100, wind: of(m.wind_speed_10m) };
    return Object.values(air).some(Number.isNaN) ? null : air; // it has not happened yet
  }

  private month(lat: number, lng: number, month: string): Month | null {
    const key = `${lat},${lng},${month}`;
    const have = this.have.get(key);
    if (have !== undefined) return have;
    this.have.set(key, null);
    const [y, m] = month.split('-').map(Number) as [number, number];
    const last = Math.min(Date.UTC(y, m, 0), Date.now());
    if (last < Date.UTC(y, m - 1, 1)) return null;
    const q = new URLSearchParams({
      latitude: String(lat), longitude: String(lng), start_date: `${month}-01`, end_date: new Date(last).toISOString().slice(0, 10),
      hourly: 'temperature_2m,precipitation,cloud_cover,wind_speed_10m', temperature_unit: 'fahrenheit', wind_speed_unit: 'mph', timeformat: 'unixtime', timezone: 'GMT',
    });
    fetch(`${ARCHIVE}?${q}`, { referrerPolicy: 'no-referrer' })
      .then((r) => (r.ok ? (r.json() as Promise<{ hourly?: Month }>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (!d?.hourly?.time.length) return;
        this.have.set(key, d.hourly);
        this.came();
      })
      .catch(() => setTimeout(() => this.have.delete(key), AGAIN)); // until then the sky is clear
    return null;
  }
}

/** "71°F, light rain" */
export function sayAir({ warm, rain, cloud }: Air): string {
  const sky = rain >= 2.5 ? 'heavy rain' : rain >= 0.5 ? 'rain' : rain >= 0.1 ? 'light rain' : cloud > 0.8 ? 'cloudy' : '';
  return `${Math.round(warm)}°F${sky && `, ${sky}`}`;
}
