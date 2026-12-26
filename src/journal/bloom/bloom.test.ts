import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLOOMS } from './kinds.ts';
import { CORNER } from './mesh.ts';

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
