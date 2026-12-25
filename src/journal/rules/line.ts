// The season line under a finger. It works like a video's: take hold anywhere and it moves from where it is, so the finger never has to
// cover the handle. (ui/ribbon.ts draws it and hears the fingers.)
import { clamp } from './maths.ts';

/** Moved further than this it is a drag, held longer than this it is a rest: neither is a tap. */
const [STILL, SHORT] = [4, 500]; // pixels, ms
/** A tap this near to today's mark means today. */
const MARK = 12; // pixels

export const isDrag = (moved: number) => moved > STILL;
export const isTap = (moved: number, ms: number) => moved <= STILL && ms <= SHORT;
/** How much of a finger's way the handle goes, by its speed in pixels a ms: day by day when slow, keeping up when quick. */
export const gain = (speed: number) => clamp(0.3 + 2.6 * speed, 0.3, 1);
/** Where on the line a tap goes, 0-1. */
export const tapped = (share: number, today: number, width: number) => (Math.abs(share - today) * width < MARK ? today : share);
