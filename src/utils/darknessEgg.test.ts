import test from 'node:test';
import assert from 'node:assert/strict';
import { lanternMask, registerTap } from './darknessEgg';

test('registerTap triggers on the third tap inside the window and resets history', () => {
  let state = registerTap([], 1000);
  assert.equal(state.triggered, false);
  state = registerTap(state.taps, 1300);
  assert.equal(state.triggered, false);
  state = registerTap(state.taps, 1600);
  assert.equal(state.triggered, true);
  assert.deepEqual(state.taps, []);
});

test('registerTap forgets taps that fall outside the window', () => {
  let state = registerTap([], 0);
  state = registerTap(state.taps, 400);
  state = registerTap(state.taps, 2000);
  assert.equal(state.triggered, false);
  assert.deepEqual(state.taps, [2000]);
});

test('lanternMask centers the lantern at rounded coordinates with a minimum radius', () => {
  const mask = lanternMask(120.6, 80.2, 10);
  assert.ok(mask.startsWith('radial-gradient(circle 40px at 121px 80px'));
  assert.ok(lanternMask(0, 0, 160).includes('circle 160px'));
});
