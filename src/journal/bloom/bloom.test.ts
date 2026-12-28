import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLOOMS } from './kinds.ts';
import { CORNER, type V3 } from './mesh.ts';
import { seatOn } from './seat.ts';

test('every plant with a body is whole: no corner lost, none out of range, and small enough for a phone', () => {
  for (const [kind, build] of Object.entries(BLOOMS)) {
    const { parts, seat, wide, reach } = build();
    let triangles = 0;
    for (const { mesh, at } of parts) {
      const corners = mesh.corners.length / CORNER;
      assert.ok(Number.isInteger(corners) && mesh.corners.every(Number.isFinite), `${kind}: a corner is lost`);
      assert.ok(mesh.triangles.every((k) => k < corners), `${kind}: a triangle has a corner that is not there`);
      assert.ok(at.every((p) => p.length === 14 && p.every(Number.isFinite)), `${kind}: one is put nowhere`);
      triangles += (mesh.triangles.length / 3) * at.length;
    }
    assert.ok(triangles > 1000 && triangles < 320_000, `${kind}: ${Math.round(triangles)} triangles`);
    assert.ok(seat.every(Number.isFinite) && wide > 0 && reach > 0, kind);
  }
});

test('an insect finds a place on every plant, with something under each foot', () => {
  const up: V3 = [-0.3, 0.8, 0.52];
  for (const [kind, build] of Object.entries(BLOOMS)) {
    const seat = seatOn(build(), { on: 'flower', up, head: [-0.8, -0.5, 0.33], eye: [0, 0, 1], low: 6, wide: false });
    assert.ok([...seat.at, ...seat.up].every(Number.isFinite), `${kind}: nowhere to sit`);
    assert.ok(Math.abs(Math.hypot(...seat.up) - 1) < 1e-6, `${kind}: its ground has no slope`);
    for (const [a, s] of [[5, 3], [5, -3], [0, 3.5], [0, -3.5], [-5.5, 3], [-5.5, -3]] as const) {
      const to = seat.hold(a, s);
      assert.ok(to.every(Number.isFinite) && Math.hypot(...to) < 8, `${kind}: a foot is pulled off its leg`);
    }
  }
});
