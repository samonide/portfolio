import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCppComplexity, TIMESENSE_PRESETS } from './complexityAnalyzer';

test('detects Dijkstra shortest path complexity O((V + E) log V) and adjacency space', () => {
  const preset = TIMESENSE_PRESETS.find((p) => p.id === 'dijkstra')!;
  const report = analyzeCppComplexity(preset.code);
  assert.equal(report.overallTime, 'O((V + E) log V)');
  assert.equal(report.overallSpace, 'O(V + E)');
  assert.ok(report.detectedPatterns.includes('Dijkstra Shortest Path'));
});

test('detects std::sort inside a linear loop as O(n² log n)', () => {
  const preset = TIMESENSE_PRESETS.find((p) => p.id === 'nested-sort')!;
  const report = analyzeCppComplexity(preset.code);
  assert.equal(report.overallTime, 'O(n² log n)');
  assert.ok(report.detectedPatterns.includes('std::sort'));
});

test('detects Floyd-Warshall triple nested loop as O(V³) with O(n²) space', () => {
  const preset = TIMESENSE_PRESETS.find((p) => p.id === 'floyd')!;
  const report = analyzeCppComplexity(preset.code);
  assert.equal(report.overallTime, 'O(V³)');
  assert.equal(report.overallSpace, 'O(n²)');
});

test('detects Fenwick tree bitwise update as O(log n)', () => {
  const preset = TIMESENSE_PRESETS.find((p) => p.id === 'fenwick')!;
  const report = analyzeCppComplexity(preset.code);
  assert.equal(report.overallTime, 'O(log n)');
  assert.ok(report.detectedPatterns.includes('Fenwick Tree / Bitwise'));
});

test('handles simple constant-time function cleanly', () => {
  const report = analyzeCppComplexity('int add(int a, int b) {\n  return a + b;\n}');
  assert.equal(report.overallTime, 'O(1)');
  assert.equal(report.overallSpace, 'O(1)');
  assert.equal(report.lineHints.length, 3);
});
