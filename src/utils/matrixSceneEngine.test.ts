import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CUBE_EDGES,
  CUBE_VERTICES,
  createCyberPackets,
  createMatrixColumns,
  generateCyberSkyline,
  project3DPoint,
  rotate3DPoint,
  stepCyberPackets,
  stepMatrixColumns,
} from './matrixSceneEngine';

test('rotate3DPoint preserves Euclidean radius and project3DPoint scales with depth', () => {
  const p = { x: 1, y: 0.5, z: -0.5 };
  const r0 = Math.hypot(p.x, p.y, p.z);
  const rotated = rotate3DPoint(p, 0.7, 1.2, 0.4);
  const r1 = Math.hypot(rotated.x, rotated.y, rotated.z);
  assert.ok(Math.abs(r0 - r1) < 1e-6);

  const near = project3DPoint({ x: 1, y: 0, z: 1.5 }, 200, 150, 40);
  const far = project3DPoint({ x: 1, y: 0, z: -1.5 }, 200, 150, 40);
  assert.ok(near.depthScale > far.depthScale);
  assert.ok(near.x > far.x);
  assert.equal(CUBE_VERTICES.length, 8);
  assert.equal(CUBE_EDGES.length, 12);
});

test('generateCyberSkyline returns deterministic far and near cyberpunk towers', () => {
  const a = generateCyberSkyline();
  const b = generateCyberSkyline();
  assert.deepEqual(a, b);
  assert.ok(a.some((t) => t.layer === 'far'));
  assert.ok(a.some((t) => t.layer === 'near' && Boolean(t.signKanji)));
});

test('stepMatrixColumns advances columns downward and wraps above the top', () => {
  let cols = createMatrixColumns(16);
  const initialY = cols[0].y;
  cols = stepMatrixColumns(cols, 0.04);
  assert.ok(cols[0].y > initialY || cols[0].y < 0);
  for (let i = 0; i < 200; i++) {
    cols = stepMatrixColumns(cols, 0.05);
  }
  assert.ok(cols.every((c) => Number.isFinite(c.y) && c.y <= 1.2));
});

test('stepCyberPackets streams packets toward viewer and recycles back to horizon', () => {
  let packets = createCyberPackets(8);
  const before = packets[0].z;
  packets = stepCyberPackets(packets, 0.05, 1.5);
  assert.ok(packets[0].z < before || packets[0].z > 3.0);
  for (let i = 0; i < 120; i++) {
    packets = stepCyberPackets(packets, 0.05, 1.2);
  }
  assert.ok(packets.every((p) => p.z >= 0.12 && p.z <= 3.5));
});
