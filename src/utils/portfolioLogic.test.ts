import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCHIVE_REPOS, PROJECTS } from '../data/samonideData';
import {
  buildContactSubmission,
  computeTypingMetrics,
  filterArchiveRepos,
  filterProjects,
  paletteIndexAfterKey,
  validateContactDraft,
} from './portfolioLogic';

test('filterProjects returns all items for All and narrows strictly by category', () => {
  assert.equal(filterProjects(PROJECTS, 'All').length, 6);
  const neovim = filterProjects(PROJECTS, 'Neovim & CLI');
  assert.ok(neovim.length >= 3);
  assert.ok(neovim.every((p) => p.category === 'Neovim & CLI'));

  const web3d = filterProjects(PROJECTS, '3D & Web');
  assert.equal(web3d.length, 2);
  assert.deepEqual(
    web3d.map((p) => p.id),
    ['gitterra', 'noksha'],
  );
});

test('filterArchiveRepos filters by language and search keyword', () => {
  const luaRepos = filterArchiveRepos(ARCHIVE_REPOS, 'Lua', '');
  assert.ok(luaRepos.length >= 3);
  assert.ok(luaRepos.every((r) => r.language === 'Lua'));

  const matching = filterArchiveRepos(ARCHIVE_REPOS, 'All', 'ffmpeg');
  assert.equal(matching.length, 1);
  assert.equal(matching[0].name, 'vyn');
});

test('computeTypingMetrics calculates WPM, accuracy, and progress accurately', () => {
  const target = 'hello world from samonide';
  const typed = 'hello worlx';
  const metrics = computeTypingMetrics(target, typed, 15);
  assert.equal(metrics.correctChars, 10);
  assert.equal(metrics.errorChars, 1);
  assert.equal(metrics.accuracy, 91);
  assert.equal(metrics.wpm, 8);
  assert.equal(metrics.progressPercent, 44);
});

test('validateContactDraft rejects empty or invalid submissions and accepts valid drafts', () => {
  const invalid = validateContactDraft({ name: '', email: 'not-an-email', message: 'hi' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.message);

  const valid = validateContactDraft({
    name: 'Alex Chen',
    email: 'alex@example.com',
    message: 'Would love to collaborate on a local-first C++ tool.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('paletteIndexAfterKey wraps arrows, clamps Enter, ignores other keys', () => {
  assert.equal(paletteIndexAfterKey('ArrowDown', 0, 3), 1);
  assert.equal(paletteIndexAfterKey('ArrowDown', 2, 3), 0);
  assert.equal(paletteIndexAfterKey('ArrowUp', 0, 3), 2);
  assert.equal(paletteIndexAfterKey('ArrowUp', 1, 3), 0);
  assert.equal(paletteIndexAfterKey('Enter', 1, 3), 1);
  assert.equal(paletteIndexAfterKey('Enter', 9, 3), 2);
  assert.equal(paletteIndexAfterKey('Enter', -1, 3), 0);
  assert.equal(paletteIndexAfterKey('a', 1, 3), null);
  assert.equal(paletteIndexAfterKey('ArrowDown', 0, 0), null);
});

test('buildContactSubmission trims fields and passes the honeypot value through', () => {
  const payload = buildContactSubmission(
    { name: '  Alex Chen ', email: ' alex@example.com ', message: '  hello there world  ' },
    'bot-filled',
  );
  assert.deepEqual(payload, {
    name: 'Alex Chen',
    email: 'alex@example.com',
    message: 'hello there world',
    _subject: 'New note from samonide.com',
    _template: 'table',
    _captcha: 'false',
    _honey: 'bot-filled',
  });
});

test('parseVimCommand resolves valid ex commands and rejects removed/unknown inputs', async () => {
  const { parseVimCommand } = await import('./portfolioLogic');
  assert.deepEqual(parseVimCommand(':dark'), { type: 'theme', value: 'dark' });
  assert.deepEqual(parseVimCommand(':washi'), { type: 'theme', value: 'light' });
  assert.deepEqual(parseVimCommand(':zenith'), { type: 'lab', tab: 'zenith' });
  assert.deepEqual(parseVimCommand(':sound'), { type: 'sound', value: 'toggle' });
  assert.deepEqual(parseVimCommand(':reset'), { type: 'reset-accent' });
  assert.equal(parseVimCommand(':lanterns'), null);
  assert.equal(parseVimCommand(':rain'), null);
  assert.equal(parseVimCommand('dark'), null);
  assert.equal(parseVimCommand(':unknown'), null);
});

test('isCyberpunkTrigger matches cyberpunk regardless of case and whitespace', async () => {
  const { isCyberpunkTrigger } = await import('./portfolioLogic');
  assert.equal(isCyberpunkTrigger('cyberpunk'), true);
  assert.equal(isCyberpunkTrigger('  CyBeRpUnK  '), true);
  assert.equal(isCyberpunkTrigger('cyber'), false);
  assert.equal(isCyberpunkTrigger(''), false);
});

test('toggleZenithSiteScheme applies clicked variant and restores rokusho when re-clicked', async () => {
  const { toggleZenithSiteScheme } = await import('./portfolioLogic');
  assert.equal(toggleZenithSiteScheme('rokusho', 'dusk'), 'dusk');
  assert.equal(toggleZenithSiteScheme('dusk', 'aurora'), 'aurora');
  assert.equal(toggleZenithSiteScheme('aurora', 'aurora'), 'rokusho');
  assert.equal(toggleZenithSiteScheme('matrix', 'rose'), 'rose');
});

test('computeAccentInk picks dark ink on luminous accents and light ink on deep accents', async () => {
  const { computeAccentInk } = await import('./portfolioLogic');
  assert.equal(computeAccentInk('#0B6E5E'), '#F7FAF9');
  assert.equal(computeAccentInk('#2DD4B5'), '#071311');
  assert.equal(computeAccentInk('#64DFDF'), '#071311');
  assert.equal(computeAccentInk('#1D5FD6'), '#F7FAF9');
});

