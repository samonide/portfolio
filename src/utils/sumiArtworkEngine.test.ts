import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBambooBend,
  createBambooGrove,
  createInitialKoi,
  generateMountainRidge,
  lerpHexColor,
  spawnRipple,
  stepKoiFish,
  stepRipples,
} from './sumiArtworkEngine';

test('lerpHexColor interpolates Washi paper day and Sumi obsidian night smoothly', () => {
  assert.equal(lerpHexColor('#F4F0E8', '#08080A', 0), 'rgb(244, 240, 232)');
  assert.equal(lerpHexColor('#F4F0E8', '#08080A', 1), 'rgb(8, 8, 10)');
  assert.equal(lerpHexColor('#000000', '#FFFFFF', 0.5), 'rgb(128, 128, 128)');
});

test('generateMountainRidge returns deterministic normalized coordinates', () => {
  const ridgeA = generateMountainRidge(1.2, 0.5, 0.12, 32);
  const ridgeB = generateMountainRidge(1.2, 0.5, 0.12, 32);
  assert.equal(ridgeA.length, 33);
  assert.deepEqual(ridgeA, ridgeB);
  assert.equal(ridgeA[0].x, 0);
  assert.equal(ridgeA[32].x, 1);
  for (const pt of ridgeA) {
    assert.ok(pt.y >= 0.12 && pt.y <= 0.72);
  }
});

test('stepKoiFish advances position and articulated spine toward water pointer', () => {
  const [koi] = createInitialKoi();
  const next = stepKoiFish(koi, 0.016, { active: true, x: 0.7, y: 0.82 }, 0.64, false);
  assert.equal(next.segments.length, koi.segments.length);
  assert.ok(Number.isFinite(next.x) && Number.isFinite(next.y));
  assert.ok(next.y > 0.64);
  assert.notEqual(next.x, koi.x);
});

test('spawnRipple and stepRipples expand waves and prune faded ripples', () => {
  const wave = spawnRipple(1, 0.5, 0.8, true, 0.2);
  const afterStep = stepRipples([wave], 0.05);
  assert.equal(afterStep.length, 1);
  assert.ok(afterStep[0].radius > wave.radius);
  assert.ok(afterStep[0].alpha < wave.alpha);

  let waves = afterStep;
  for (let i = 0; i < 40; i++) {
    waves = stepRipples(waves, 0.05);
  }
  assert.equal(waves.length, 0);
});

test('computeBambooBend bends away from nearby pointer and stays bounded', () => {
  const [leftStalk] = createBambooGrove();
  let stalk = leftStalk;
  for (let i = 0; i < 20; i++) {
    stalk = computeBambooBend(
      stalk,
      i * 0.016,
      0.016,
      { active: true, x: 0.02, y: 0.4, vx: 0.08 },
      1.6,
    );
  }
  assert.ok(stalk.bend > 0.01, 'stalk on right of pointer should bend rightward');
  assert.ok(Math.abs(stalk.bend) <= 0.24);
});

test('isMobileViewportWidth strictly isolates mobile (<768px) from desktop (>=768px)', async () => {
  const { isMobileViewportWidth } = await import('./useIsMobile');
  assert.equal(isMobileViewportWidth(390), true);
  assert.equal(isMobileViewportWidth(767), true);
  assert.equal(isMobileViewportWidth(768), false);
  assert.equal(isMobileViewportWidth(1440), false);
});

