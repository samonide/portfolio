import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ZEN_CHAPTERS,
  computeMobileParallax,
  getZenChapterMeta,
  shouldApplySiteAccentOnVariantSelect,
} from './mobileZen';

test('getZenChapterMeta resolves known chapter ids and falls back to top', () => {
  assert.equal(ZEN_CHAPTERS.length, 5);
  assert.deepEqual(getZenChapterMeta('work'), {
    id: 'work',
    kanji: '作',
    index: '02',
    label: 'Work',
  });
  assert.deepEqual(getZenChapterMeta('connect'), {
    id: 'connect',
    kanji: '縁',
    index: '05',
    label: 'Connect',
  });
  assert.equal(getZenChapterMeta('unknown').id, 'top');
});

test('computeMobileParallax clamps scroll progress and returns GPU-friendly offsets', () => {
  const atTop = computeMobileParallax(0, 844);
  assert.equal(atTop.progress, 0);
  assert.equal(atTop.heroImageY, 0);
  assert.equal(atTop.watermarkY, -22);

  const mid = computeMobileParallax(422, 844);
  assert.equal(mid.progress, 0.5);
  assert.equal(mid.heroImageY, 13);
  assert.equal(mid.watermarkY, 0);

  const far = computeMobileParallax(2000, 844);
  assert.equal(far.progress, 1);
  assert.equal(far.heroImageY, 26);
  assert.equal(far.watermarkY, 22);
});

test('shouldApplySiteAccentOnVariantSelect enables live accent tinting on desktop and stays Zen on mobile', () => {
  assert.equal(shouldApplySiteAccentOnVariantSelect(false), true);
  assert.equal(shouldApplySiteAccentOnVariantSelect(true), false);
});
