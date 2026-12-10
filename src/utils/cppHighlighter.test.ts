import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCursorLineCol,
  resolveComplexityCurveMeta,
  tokenizeCppLine,
} from './cppHighlighter';

test('tokenizeCppLine preserves exact characters and classifies keywords, STL types, numbers, and functions', () => {
  const line = '    vector<long long> dist(n, 1e18); // init';
  const tokens = tokenizeCppLine(line);
  assert.equal(tokens.map((t) => t.text).join(''), line);
  assert.ok(tokens.some((t) => t.text === 'vector' && t.kind === 'type'));
  assert.ok(tokens.some((t) => t.text === 'long' && t.kind === 'keyword'));
  assert.ok(tokens.some((t) => t.text === 'dist' && t.kind === 'func'));
  assert.ok(tokens.some((t) => t.text === '1e18' && t.kind === 'number'));
  assert.ok(tokens.some((t) => t.text === '// init' && t.kind === 'comment'));
});

test('resolveComplexityCurveMeta classifies Big-O tiers and safe competitive input bounds', () => {
  assert.equal(resolveComplexityCurveMeta('O(1)').tier, 'constant');
  assert.equal(resolveComplexityCurveMeta('O(log n)').tier, 'log');
  assert.equal(resolveComplexityCurveMeta('O(n)').tier, 'linear');
  assert.equal(resolveComplexityCurveMeta('O((V + E) log V)').tier, 'nlogn');
  assert.equal(resolveComplexityCurveMeta('O(n² log n)').tier, 'quadratic');
  assert.equal(resolveComplexityCurveMeta('O(V³)').tier, 'cubic');
});

test('getCursorLineCol computes accurate 1-based line and column offsets', () => {
  const src = 'void f() {\n    int x = 1;\n}';
  assert.deepEqual(getCursorLineCol(src, 0), { line: 1, col: 1 });
  assert.deepEqual(getCursorLineCol(src, 11), { line: 2, col: 1 });
  assert.deepEqual(getCursorLineCol(src, 15), { line: 2, col: 5 });
});
