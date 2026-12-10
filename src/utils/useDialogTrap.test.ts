import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTrapIndex } from './useDialogTrap';

test('resolveTrapIndex wraps at both ends and lets middle Tab move naturally', () => {
  assert.equal(resolveTrapIndex(2, false, 3), 0);
  assert.equal(resolveTrapIndex(0, true, 3), 2);
  assert.equal(resolveTrapIndex(1, false, 3), null);
  assert.equal(resolveTrapIndex(1, true, 3), null);
  assert.equal(resolveTrapIndex(0, false, 1), 0);
});

test('resolveTrapIndex pulls outside focus to the nearest end', () => {
  assert.equal(resolveTrapIndex(-1, false, 3), 0);
  assert.equal(resolveTrapIndex(-1, true, 3), 2);
  assert.equal(resolveTrapIndex(0, false, 0), null);
});
