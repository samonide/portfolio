import test from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE } from '../data/samonideData';
import {
  applyGitHubMetrics,
  formatLinesOfCode,
  parseProfileSvgStats,
} from './githubStats';

test('formatLinesOfCode formats millions and thousands conservatively with + suffix', () => {
  assert.equal(formatLinesOfCode(1_848_931), '1.84M+');
  assert.equal(formatLinesOfCode(2_050_000), '2.05M+');
  assert.equal(formatLinesOfCode(425_900), '425.9K+');
  assert.equal(formatLinesOfCode(850), '850');
});

test('parseProfileSvgStats extracts repo_data and loc_data from profile SVG', () => {
  const sampleSvg = `
    <svg>
      <text><tspan class="value" id="repo_data">31</tspan></text>
      <text><tspan class="value" id="loc_data">1,848,931</tspan></text>
    </svg>
  `;
  const parsed = parseProfileSvgStats(sampleSvg);
  assert.equal(parsed.repos, 31);
  assert.equal(parsed.linesOfCode, 1_848_931);
});

test('parseProfileSvgStats returns undefined fields when SVG has no matching ids', () => {
  const parsed = parseProfileSvgStats('<svg><text>no data</text></svg>');
  assert.equal(parsed.repos, undefined);
  assert.equal(parsed.linesOfCode, undefined);
});

test('applyGitHubMetrics updates repo count and LOC while leaving other metrics intact', () => {
  const updated = applyGitHubMetrics(PROFILE.metrics, {
    publicRepos: 34,
    linesOfCode: 2_125_400,
    fetchedAt: Date.now(),
  });
  assert.equal(updated[0].value, '34');
  assert.equal(updated[1].value, '2.12M+');
  assert.equal(updated[2].value, PROFILE.metrics[2].value);
  assert.equal(updated[3].value, PROFILE.metrics[3].value);
});
