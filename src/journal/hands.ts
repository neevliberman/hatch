// Fingers, mouse and wheel on the drawing, turned into five plain requests. What they mean is main.ts's business.
import type { Point } from './rules/space.ts';

export interface Pinch {
  /** the fingers' distance when they landed over their distance now: above 1, zooming out */
  ratio: number;
  /** ground under the fingers when they landed */
  under: Point;
  /** middle of the fingers, pixels */
  x: number;
  y: number;
}
export interface Hands {
  touch(x: number, y: number): void;
  tap(x: number, y: number): void;
  /** `dt`: seconds since the finger last moved */
  drag(dx: number, dy: number, dt: number): void;
  /** the finger that dragged has let go; `rested`: it had stopped before */
  drop(rested: boolean): void;
  /** a flick to the side: 1 = on to the right */
  swipe(way: 1 | -1): void;
  pinchStart(): void;
  pinch(p: Pinch): void;
  pinchEnd(): void;
}

export function listen(view: HTMLElement, groundAt: (x: number, y: number) => Point, on: Hands): { deaf(): void } {
  const fingers = new Map<number, { x: number; y: number; x0: number; y0: number }>();
  let moved = 0;
  let last = 0;
  let pinching: { apart: number; under: Point } | null = null;

  const pair = () => {
    const [a, b] = [...fingers.values()];
    return { apart: Math.max(20, Math.hypot(a!.x - b!.x, a!.y - b!.y)), x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 };
  };
  view.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    view.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
    if (fingers.size === 1) {
      moved = 0;
      last = e.timeStamp;
      on.touch(e.clientX, e.clientY);
    }
    if (fingers.size === 2) {
      const p = pair();
      pinching = { apart: p.apart, under: groundAt(p.x, p.y) };
      moved = Infinity; // lifting the fingers one by one is no tap
      on.pinchStart();
    }
  });
  view.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const [dx, dy] = [e.clientX - f.x, e.clientY - f.y];
    f.x = e.clientX;
    f.y = e.clientY;
    moved += Math.hypot(dx, dy);
    if (pinching && fingers.size > 1) {
      const p = pair();
      on.pinch({ ratio: pinching.apart / p.apart, under: pinching.under, x: p.x, y: p.y });
    } else if (fingers.size === 1 && !pinching && moved > 6) on.drag(dx, dy, (e.timeStamp - last) / 1000);
    last = e.timeStamp;
  });
  const lift = (e: PointerEvent) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    fingers.delete(e.pointerId);
    if (pinching) {
      if (fingers.size < 2) {
        pinching = null;
        on.pinchEnd();
      }
      return;
    }
    if (moved > 6) on.drop(e.timeStamp - last > 90);
    if (e.type === 'pointercancel') return;
    const [dx, dy] = [e.clientX - f.x0, e.clientY - f.y0];
    if (moved <= 9) on.tap(e.clientX, e.clientY);
    else if (Number.isFinite(moved) && Math.abs(dx) > 44 && Math.abs(dx) > 1.4 * Math.abs(dy)) on.swipe(dx < 0 ? 1 : -1);
  };
  view.addEventListener('pointerup', lift);
  view.addEventListener('pointercancel', lift);

  // A wheel turn (or a trackpad pinch) is a pinch whose end is a short silence.
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let turned = 1;
  let under: Point = { x: 0, z: 0 };
  let deafTo = 0;
  let [gone, went] = [0, -1000];
  let settled: ReturnType<typeof setTimeout> | undefined;
  view.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (e.timeStamp < deafTo) return deaf(); // the rest of a turn that has done its work
      const lines = e.deltaMode === 1 ? 24 : 1; // Firefox counts lines
      // two fingers going sideways on a trackpad, or Shift with a wheel, go along instead
      const along = e.ctrlKey ? 0 : (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * lines;
      if (quiet === undefined && Math.abs(along) > (e.shiftKey ? 0 : Math.abs(e.deltaY * lines) * 1.2)) {
        if (e.timeStamp - went > 200) gone = 0;
        went = e.timeStamp;
        const was = gone;
        gone += along;
        on.drag(-along, 0, 0.016);
        if (Math.abs(was) < 60 && Math.abs(gone) >= 60) on.swipe(gone > 0 ? 1 : -1); // once for each push
        clearTimeout(settled);
        settled = setTimeout(() => on.drop(true), 120);
        return;
      }
      if (quiet === undefined) {
        turned = 1;
        under = groundAt(e.clientX, e.clientY);
        on.pinchStart();
      }
      clearTimeout(quiet);
      turned *= Math.exp(Math.max(-90, Math.min(90, e.deltaY * lines)) * (e.ctrlKey ? 0.012 : 0.0032));
      on.pinch({ ratio: turned, under, x: e.clientX, y: e.clientY });
      quiet = setTimeout(() => {
        quiet = undefined;
        on.pinchEnd();
      }, 220);
    },
    { passive: false },
  );
  // Safari on a Mac tells of a trackpad pinch in events of its own. On a phone the fingers have said it all.
  let grown: Point | null = null;
  const gesture = (how: string, then: (e: MouseEvent & { scale: number }) => void) =>
    view.addEventListener(how, (e) => {
      e.preventDefault();
      if (!fingers.size) then(e as MouseEvent & { scale: number });
    });
  gesture('gesturestart', (e) => {
    grown = groundAt(e.clientX, e.clientY);
    on.pinchStart();
  });
  gesture('gesturechange', (e) => grown && on.pinch({ ratio: 1 / e.scale, under: grown, x: e.clientX, y: e.clientY }));
  gesture('gestureend', () => {
    if (grown) on.pinchEnd();
    grown = null;
  });
  /** Ignore the wheel until it has been silent for a moment. */
  const deaf = () => void (deafTo = performance.now() + 300);
  return { deaf };
}
