import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveActiveChapter, type ChapterSectionMetric } from './scrollChapter';

const SECTIONS: ChapterSectionMetric[] = [
  { id: 'top', top: 0 },
  { id: 'work', top: 820 },
  { id: 'lab', top: 1960 },
  { id: 'craft', top: 2920 },
  { id: 'connect', top: 3780 },
];

test('resolveActiveChapter transitions monotonically through every chapter without skipping', () => {
  const vh = 900;
  const docH = 4500;

  assert.equal(resolveActiveChapter(SECTIONS, 0, vh, docH), 'top');
  assert.equal(resolveActiveChapter(SECTIONS, 300, vh, docH), 'top');
  // Activation line = scrollY + 280 -> crosses work (820) at scrollY = 540
  assert.equal(resolveActiveChapter(SECTIONS, 560, vh, docH), 'work');
  assert.equal(resolveActiveChapter(SECTIONS, 1400, vh, docH), 'work');
  // Crosses lab (1960) at scrollY = 1680
  assert.equal(resolveActiveChapter(SECTIONS, 1700, vh, docH), 'lab');
  // Crosses craft (2920) at scrollY = 2640
  assert.equal(resolveActiveChapter(SECTIONS, 2660, vh, docH), 'craft');
  // Crosses connect (3780) at scrollY = 3500
  assert.equal(resolveActiveChapter(SECTIONS, 3520, vh, docH), 'connect');
});

test('resolveActiveChapter locks to final chapter when scrolled to bottom of page', () => {
  const vh = 900;
  const docH = 4200;
  // Even if connect top is slightly below activation line on tall monitors, reaching bottom selects connect
  assert.equal(resolveActiveChapter(SECTIONS, 3290, vh, docH), 'connect');
});
