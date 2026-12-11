export type ArtworkMode = 'brush' | 'ripple' | 'wind';
export type KoiSchemeId = 'rokusho' | 'dusk' | 'aurora' | 'rose' | 'ocean' | 'forest';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface RippleWave {
  id: number;
  x: number; // normalized 0..1
  y: number; // normalized 0..1 (in water region)
  radius: number; // normalized width units
  maxRadius: number;
  alpha: number;
  accent: boolean;
}

export interface InkStrokePoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  width: number;
  life: number; // 1 -> 0
  accent: boolean;
}

export interface InkStroke {
  id: number;
  points: InkStrokePoint[];
}

export interface DriftParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  kind: 'petal' | 'ember' | 'ink';
  phase: number;
}

export interface Raindrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  alpha: number;
  targetWaterY: number;
}

export interface KoiSegment {
  x: number;
  y: number;
}

export interface KoiFish {
  id: string;
  schemeId: KoiSchemeId;
  x: number; // normalized 0..1
  y: number; // normalized water y (0.64..0.95)
  angle: number;
  speed: number;
  baseSpeed: number;
  targetX: number;
  targetY: number;
  phase: number;
  size: number;
  bodyDay: string;
  bodyNight: string;
  finDay: string;
  finNight: string;
  hoverOffsetX: number;
  hoverOffsetY: number;
  segments: KoiSegment[];
}

export interface BambooStalk {
  baseX: number; // normalized 0..1
  height: number; // normalized 0..1
  thickness: number;
  bend: number;
  bendVelocity: number;
  phase: number;
  nodes: number;
  side: 'left' | 'right';
}

export interface InkBird {
  x: number;
  y: number;
  speed: number;
  scale: number;
  flapPhase: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function parseHex(hex: string): RgbColor {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function lerpHexColor(hexA: string, hexB: string, t: number): string {
  const clamped = clamp(t, 0, 1);
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  const r = Math.round(lerp(a.r, b.r, clamped));
  const g = Math.round(lerp(a.g, b.g, clamped));
  const bl = Math.round(lerp(a.b, b.b, clamped));
  return `rgb(${r}, ${g}, ${bl})`;
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function lerpRgbaColor(hexA: string, hexB: string, t: number, alpha: number): string {
  const clamped = clamp(t, 0, 1);
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  const r = Math.round(lerp(a.r, b.r, clamped));
  const g = Math.round(lerp(a.g, b.g, clamped));
  const bl = Math.round(lerp(a.b, b.b, clamped));
  return `rgba(${r}, ${g}, ${bl}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

/**
 * Deterministic multi-octave silhouette ridge generator for Sumi-e mountain layers.
 */
export function generateMountainRidge(
  seed: number,
  baseY: number,
  amplitude: number,
  segments = 48,
): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= segments; i++) {
    const x = i / segments;
    const wave1 = Math.sin(x * Math.PI * 2.2 + seed) * 0.52;
    const wave2 = Math.sin(x * Math.PI * 5.4 + seed * 1.9) * 0.27;
    const wave3 = Math.cos(x * Math.PI * 10.6 + seed * 0.7) * 0.13;
    const peakEnvelope = Math.sin(x * Math.PI) * 0.35 + 0.65;
    const ridgeSharp = Math.abs(Math.sin(x * Math.PI * 3.1 + seed * 1.3)) * 0.28;
    const offset = (wave1 + wave2 + wave3 - ridgeSharp) * amplitude * peakEnvelope;
    points.push({ x, y: clamp(baseY + offset, 0.12, 0.72) });
  }
  return points;
}

export function createInitialKoi(): KoiFish[] {
  const makeSegments = (x: number, y: number, angle: number, count = 8): KoiSegment[] =>
    Array.from({ length: count }, (_, idx) => ({
      x: x - Math.cos(angle) * idx * 0.011,
      y: y - Math.sin(angle) * idx * 0.011,
    }));

  return [
    {
      id: 'koi-rokusho',
      schemeId: 'rokusho',
      x: 0.28,
      y: 0.75,
      angle: 0.18,
      speed: 0.052,
      baseSpeed: 0.052,
      targetX: 0.72,
      targetY: 0.82,
      phase: 0,
      size: 1.0,
      bodyDay: '#0B6E5E',
      bodyNight: '#2DD4B5',
      finDay: '#B3822C',
      finNight: '#E0AD53',
      hoverOffsetX: -0.07,
      hoverOffsetY: -0.02,
      segments: makeSegments(0.28, 0.75, 0.18),
    },
    {
      id: 'koi-dusk',
      schemeId: 'dusk',
      x: 0.72,
      y: 0.84,
      angle: Math.PI - 0.24,
      speed: 0.048,
      baseSpeed: 0.048,
      targetX: 0.24,
      targetY: 0.77,
      phase: 1.4,
      size: 0.94,
      bodyDay: '#6C53C9',
      bodyNight: '#BBA6F7',
      finDay: '#4C82D8',
      finNight: '#89B4FA',
      hoverOffsetX: 0.07,
      hoverOffsetY: 0.03,
      segments: makeSegments(0.72, 0.84, Math.PI - 0.24),
    },
    {
      id: 'koi-rose',
      schemeId: 'rose',
      x: 0.46,
      y: 0.89,
      angle: -0.25,
      speed: 0.05,
      baseSpeed: 0.05,
      targetX: 0.82,
      targetY: 0.74,
      phase: 2.8,
      size: 0.9,
      bodyDay: '#C24D74',
      bodyNight: '#E89AB0',
      finDay: '#8D6BB8',
      finNight: '#C4A7E7',
      hoverOffsetX: -0.03,
      hoverOffsetY: 0.06,
      segments: makeSegments(0.46, 0.89, -0.25),
    },
    {
      id: 'koi-aurora',
      schemeId: 'aurora',
      x: 0.82,
      y: 0.73,
      angle: Math.PI + 0.22,
      speed: 0.054,
      baseSpeed: 0.054,
      targetX: 0.34,
      targetY: 0.88,
      phase: 4.1,
      size: 0.86,
      bodyDay: '#0E8F98',
      bodyNight: '#64DFDF',
      finDay: '#D16C9E',
      finNight: '#F0A6CA',
      hoverOffsetX: 0.09,
      hoverOffsetY: -0.04,
      segments: makeSegments(0.82, 0.73, Math.PI + 0.22),
    },
    {
      id: 'koi-ocean',
      schemeId: 'ocean',
      x: 0.18,
      y: 0.87,
      angle: 0.08,
      speed: 0.046,
      baseSpeed: 0.046,
      targetX: 0.64,
      targetY: 0.76,
      phase: 5.2,
      size: 0.88,
      bodyDay: '#166FA8',
      bodyNight: '#5CE1E6',
      finDay: '#4299E1',
      finNight: '#7CC6FE',
      hoverOffsetX: -0.1,
      hoverOffsetY: 0.04,
      segments: makeSegments(0.18, 0.87, 0.08),
    },
    {
      id: 'koi-forest',
      schemeId: 'forest',
      x: 0.58,
      y: 0.74,
      angle: 2.85,
      speed: 0.044,
      baseSpeed: 0.044,
      targetX: 0.18,
      targetY: 0.86,
      phase: 6.4,
      size: 0.84,
      bodyDay: '#3B7A4A',
      bodyNight: '#A7D49B',
      finDay: '#5FA27A',
      finNight: '#88C9A1',
      hoverOffsetX: 0.03,
      hoverOffsetY: -0.06,
      segments: makeSegments(0.58, 0.74, 2.85),
    },
  ];
}

/**
 * Hit-tests a normalized canvas point against all koi spine segments, returning the
 * closest fish within hitRadius (or null if none was double-clicked).
 */
export function findKoiAtPoint(
  koiList: KoiFish[],
  nx: number,
  ny: number,
  hitRadius = 0.085,
): KoiFish | null {
  let closest: KoiFish | null = null;
  let bestDist = hitRadius;
  for (const fish of koiList) {
    for (const seg of fish.segments) {
      const dist = Math.hypot(seg.x - nx, seg.y - ny);
      if (dist < bestDist) {
        bestDist = dist;
        closest = fish;
      }
    }
  }
  return closest;
}

export function stepKoiFish(
  koi: KoiFish,
  dt: number,
  pointer: { active: boolean; x: number; y: number },
  waterLineY: number,
  scatterPulse = false,
): KoiFish {
  const safeDt = clamp(dt, 0.001, 0.05);
  let targetX = koi.targetX;
  let targetY = koi.targetY;
  let desiredSpeed = koi.baseSpeed;

  const pointerInWater = pointer.active && pointer.y > waterLineY + 0.02;

  if (pointerInWater) {
    if (scatterPulse) {
      const awayX = koi.x - pointer.x;
      const awayY = koi.y - pointer.y;
      targetX = clamp(koi.x + Math.sign(awayX || 1) * 0.26, 0.12, 0.88);
      targetY = clamp(koi.y + Math.sign(awayY || 1) * 0.11, waterLineY + 0.05, 0.93);
      desiredSpeed = koi.baseSpeed * 2.05;
    } else {
      targetX = clamp(pointer.x + koi.hoverOffsetX, 0.1, 0.9);
      targetY = clamp(pointer.y + koi.hoverOffsetY, waterLineY + 0.05, 0.93);
      desiredSpeed = koi.baseSpeed * 1.4;
    }
  } else {
    const distToTarget = Math.hypot(targetX - koi.x, targetY - koi.y);
    if (distToTarget < 0.06) {
      const nextPhase = koi.phase + 1.7;
      targetX = 0.5 + Math.cos(nextPhase * 0.85) * 0.36;
      targetY = waterLineY + 0.08 + (Math.sin(nextPhase * 1.4) * 0.5 + 0.5) * 0.22;
    }
  }

  const desiredAngle = Math.atan2(targetY - koi.y, targetX - koi.x);
  let angleDiff = desiredAngle - koi.angle;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

  const nextAngle = koi.angle + angleDiff * clamp(safeDt * 3.4, 0, 1);
  const nextSpeed = lerp(koi.speed, desiredSpeed, clamp(safeDt * 3.5, 0, 1));
  const nextPhase = koi.phase + safeDt * (4.8 + nextSpeed * 24);

  const wobble = Math.sin(nextPhase) * 0.08;
  const moveAngle = nextAngle + wobble;
  const nextX = clamp(koi.x + Math.cos(moveAngle) * nextSpeed * safeDt, 0.08, 0.92);
  const nextY = clamp(koi.y + Math.sin(moveAngle) * nextSpeed * safeDt, waterLineY + 0.05, 0.94);

  const segmentSpacing = 0.013 * koi.size;
  const nextSegments: KoiSegment[] = [{ x: nextX, y: nextY }];
  for (let i = 1; i < koi.segments.length; i++) {
    const prev = nextSegments[i - 1];
    const curr = koi.segments[i];
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const tailSway = Math.sin(nextPhase - i * 0.7) * 0.0014 * (i / koi.segments.length);
    const nx = prev.x + (dx / dist) * segmentSpacing - (dy / dist) * tailSway;
    const ny = prev.y + (dy / dist) * segmentSpacing + (dx / dist) * tailSway;
    nextSegments.push({ x: nx, y: ny });
  }

  return {
    ...koi,
    x: nextX,
    y: nextY,
    angle: nextAngle,
    speed: nextSpeed,
    targetX,
    targetY,
    phase: nextPhase,
    segments: nextSegments,
  };
}

export function spawnRipple(
  nextId: number,
  x: number,
  y: number,
  accent = false,
  maxRadius = 0.24,
): RippleWave {
  return {
    id: nextId,
    x: clamp(x, 0.04, 0.96),
    y: clamp(y, 0.58, 0.98),
    radius: 0.012,
    maxRadius,
    alpha: 0.78,
    accent,
  };
}

export function stepRipples(ripples: RippleWave[], dt: number): RippleWave[] {
  const safeDt = clamp(dt, 0.001, 0.05);
  const updated: RippleWave[] = [];
  for (const wave of ripples) {
    const nextRadius = wave.radius + safeDt * 0.16;
    const progress = nextRadius / wave.maxRadius;
    const nextAlpha = (1 - progress) * 0.78;
    if (progress < 1 && nextAlpha > 0.015) {
      updated.push({
        ...wave,
        radius: nextRadius,
        alpha: nextAlpha,
      });
    }
  }
  return updated;
}

export function createBambooGrove(): BambooStalk[] {
  return [
    { baseX: 0.06, height: 0.68, thickness: 4.2, bend: 0, bendVelocity: 0, phase: 0.3, nodes: 6, side: 'left' },
    { baseX: 0.115, height: 0.52, thickness: 3.1, bend: 0, bendVelocity: 0, phase: 1.5, nodes: 5, side: 'left' },
    { baseX: 0.935, height: 0.64, thickness: 3.9, bend: 0, bendVelocity: 0, phase: 2.7, nodes: 6, side: 'right' },
    { baseX: 0.885, height: 0.46, thickness: 2.7, bend: 0, bendVelocity: 0, phase: 4.1, nodes: 4, side: 'right' },
  ];
}

export function computeBambooBend(
  stalk: BambooStalk,
  timeSec: number,
  dt: number,
  pointer: { active: boolean; x: number; y: number; vx: number },
  windBoost = 1,
): BambooStalk {
  const safeDt = clamp(dt, 0.001, 0.05);
  const ambientSway = Math.sin(timeSec * 1.15 + stalk.phase) * 0.028 * windBoost;

  let pointerForce = 0;
  if (pointer.active) {
    const dx = stalk.baseX - pointer.x;
    const dist = Math.abs(dx);
    if (dist < 0.34) {
      const influence = 1 - dist / 0.34;
      const pushDir = dx >= 0 ? 1 : -1;
      pointerForce = (pushDir * 0.085 + clamp(pointer.vx * 0.4, -0.09, 0.09)) * influence * windBoost;
    }
  }

  const targetBend = clamp(ambientSway + pointerForce, -0.22, 0.22);
  const springK = 26;
  const damping = 5.4;
  const accel = (targetBend - stalk.bend) * springK - stalk.bendVelocity * damping;
  const nextVel = stalk.bendVelocity + accel * safeDt;
  const nextBend = clamp(stalk.bend + nextVel * safeDt, -0.24, 0.24);

  return {
    ...stalk,
    bend: nextBend,
    bendVelocity: nextVel,
  };
}

export function createInitialParticles(count = 26): DriftParticle[] {
  const items: DriftParticle[] = [];
  for (let i = 0; i < count; i++) {
    const ratio = i / count;
    items.push({
      x: (ratio * 1.37) % 1,
      y: (ratio * 0.83 + 0.08) % 0.92,
      vx: -0.015 - (i % 5) * 0.004,
      vy: 0.018 + (i % 4) * 0.006,
      size: 2.2 + (i % 4) * 1.15,
      rotation: (i * 0.9) % (Math.PI * 2),
      vRot: (i % 2 === 0 ? 1 : -1) * (0.6 + (i % 3) * 0.35),
      alpha: 0.42 + (i % 4) * 0.14,
      kind: i % 3 === 0 ? 'ink' : 'petal',
      phase: i * 0.7,
    });
  }
  return items;
}

export function createInitialBirds(): InkBird[] {
  return [
    { x: 0.22, y: 0.24, speed: 0.022, scale: 1.0, flapPhase: 0.2 },
    { x: 0.27, y: 0.275, speed: 0.019, scale: 0.78, flapPhase: 1.6 },
    { x: 0.17, y: 0.29, speed: 0.02, scale: 0.65, flapPhase: 2.9 },
  ];
}

export function createInitialRain(count = 44, waterLineY = 0.635): Raindrop[] {
  const drops: Raindrop[] = [];
  for (let i = 0; i < count; i++) {
    const ratio = (i + 0.5) / count;
    drops.push({
      x: (ratio * 1.73) % 1,
      y: (ratio * 1.29) % 0.95,
      vx: -0.14 - (i % 3) * 0.03,
      vy: 0.95 + (i % 5) * 0.14,
      length: 0.032 + (i % 4) * 0.009,
      alpha: 0.18 + (i % 4) * 0.08,
      targetWaterY: waterLineY + 0.03 + ((i * 19) % 28) / 100,
    });
  }
  return drops;
}

export function stepRain(
  drops: Raindrop[],
  dt: number,
  waterLineY = 0.635,
): { drops: Raindrop[]; splashes: { x: number; y: number }[] } {
  const safeDt = clamp(dt, 0.001, 0.05);
  const splashes: { x: number; y: number }[] = [];

  const nextDrops = drops.map((d, idx) => {
    let nx = d.x + d.vx * safeDt;
    let ny = d.y + d.vy * safeDt;

    if (ny >= d.targetWaterY) {
      if (idx % 3 === 0) {
        splashes.push({ x: clamp(nx, 0.06, 0.94), y: clamp(d.targetWaterY, waterLineY + 0.02, 0.95) });
      }
      ny = -0.05 - ((idx * 13) % 15) / 100;
      nx = (nx + 0.31 + (idx % 7) * 0.09) % 1.08;
    }
    if (nx < -0.08) nx += 1.16;

    return { ...d, x: nx, y: ny };
  });

  return { drops: nextDrops, splashes };
}

export function stepSkyInkStrokes(strokes: InkStroke[], dt: number): InkStroke[] {
  const safeDt = clamp(dt, 0.001, 0.05);
  const decay = safeDt * 0.26;
  const remaining: InkStroke[] = [];
  for (const stroke of strokes) {
    const nextPoints = stroke.points
      .map((pt) => ({ ...pt, life: pt.life - decay }))
      .filter((pt) => pt.life > 0.02);
    if (nextPoints.length > 1) {
      remaining.push({ ...stroke, points: nextPoints });
    }
  }
  return remaining;
}
