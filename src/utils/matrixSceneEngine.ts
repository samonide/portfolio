import { clamp } from './sumiArtworkEngine';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface MatrixRainColumn {
  x: number; // normalized 0..1
  y: number; // normalized -0.4..1.2
  speed: number;
  length: number;
  depth: number; // 0.35 (far) .. 1.0 (near)
  seed: number;
}

export interface CyberBuilding {
  x: number; // normalized left 0..1
  w: number; // normalized width
  h: number; // normalized height above horizon
  layer: 'far' | 'near';
  hasSpire: boolean;
  spireHeight: number;
  windowRows: number;
  windowCols: number;
  signKanji?: string;
  seed: number;
}

export interface CyberPacket {
  id: number;
  laneX: number; // -2.4..2.4 world lane
  z: number; // 0.15 (near) .. 3.5 (horizon)
  speed: number;
  length: number;
  pulsePhase: number;
}

export const MATRIX_GLYPHS = '01011001ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ';

export const CUBE_VERTICES: Vec3[] = [
  { x: -1, y: -1, z: -1 },
  { x: 1, y: -1, z: -1 },
  { x: 1, y: 1, z: -1 },
  { x: -1, y: 1, z: -1 },
  { x: -1, y: -1, z: 1 },
  { x: 1, y: -1, z: 1 },
  { x: 1, y: 1, z: 1 },
  { x: -1, y: 1, z: 1 },
];

export const CUBE_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

export const OCTA_VERTICES: Vec3[] = [
  { x: 0, y: -1.15, z: 0 },
  { x: 0, y: 1.15, z: 0 },
  { x: -1.05, y: 0, z: 0 },
  { x: 1.05, y: 0, z: 0 },
  { x: 0, y: 0, z: -1.05 },
  { x: 0, y: 0, z: 1.05 },
];

export const OCTA_EDGES: [number, number][] = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2],
];

export function rotate3DPoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  // Rotate around X
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = p.y * cosX - p.z * sinX;
  const z1 = p.y * sinX + p.z * cosX;

  // Rotate around Y
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x2 = p.x * cosY + z1 * sinY;
  const z2 = -p.x * sinY + z1 * cosY;

  // Rotate around Z
  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  return {
    x: x2 * cosZ - y1 * sinZ,
    y: x2 * sinZ + y1 * cosZ,
    z: z2,
  };
}

export function project3DPoint(
  p: Vec3,
  cx: number,
  cy: number,
  scale: number,
  cameraDist = 4.2,
): { x: number; y: number; depthScale: number } {
  const safeDist = Math.max(1.2, cameraDist - p.z);
  const depthScale = cameraDist / safeDist;
  return {
    x: cx + p.x * scale * depthScale,
    y: cy + p.y * scale * depthScale,
    depthScale,
  };
}

export function generateCyberSkyline(): CyberBuilding[] {
  const signs = ['電脳', '零壱', '覚醒', '核'];
  const buildings: CyberBuilding[] = [];

  // Far megastructure skyline
  const farLayout = [
    { x: -0.02, w: 0.11, h: 0.24, spire: true },
    { x: 0.08, w: 0.09, h: 0.31, spire: false },
    { x: 0.16, w: 0.12, h: 0.21, spire: true },
    { x: 0.27, w: 0.08, h: 0.28, spire: false },
    { x: 0.35, w: 0.11, h: 0.18, spire: false },
    { x: 0.48, w: 0.09, h: 0.23, spire: true },
    { x: 0.58, w: 0.13, h: 0.29, spire: false },
    { x: 0.7, w: 0.1, h: 0.34, spire: true },
    { x: 0.79, w: 0.11, h: 0.25, spire: false },
    { x: 0.89, w: 0.13, h: 0.3, spire: true },
  ];

  farLayout.forEach((b, idx) => {
    buildings.push({
      x: b.x,
      w: b.w,
      h: b.h,
      layer: 'far',
      hasSpire: b.spire,
      spireHeight: b.spire ? 0.055 + (idx % 3) * 0.02 : 0,
      windowRows: 6 + (idx % 5),
      windowCols: 3 + (idx % 3),
      seed: idx * 31 + 7,
    });
  });

  // Near foreground brutalist towers framing the center cyber-core
  const nearLayout = [
    { x: -0.03, w: 0.13, h: 0.22, spire: true, signIdx: 0 },
    { x: 0.11, w: 0.095, h: 0.15, spire: false, signIdx: -1 },
    { x: 0.21, w: 0.075, h: 0.11, spire: false, signIdx: 1 },
    { x: 0.72, w: 0.085, h: 0.14, spire: false, signIdx: 2 },
    { x: 0.8, w: 0.1, h: 0.2, spire: true, signIdx: -1 },
    { x: 0.89, w: 0.14, h: 0.26, spire: true, signIdx: 3 },
  ];

  nearLayout.forEach((b, idx) => {
    buildings.push({
      x: b.x,
      w: b.w,
      h: b.h,
      layer: 'near',
      hasSpire: b.spire,
      spireHeight: b.spire ? 0.065 + (idx % 2) * 0.025 : 0,
      windowRows: 5 + (idx % 4),
      windowCols: 3 + (idx % 2),
      signKanji: b.signIdx >= 0 ? signs[b.signIdx] : undefined,
      seed: idx * 53 + 19,
    });
  });

  return buildings;
}

export function createMatrixColumns(count = 28): MatrixRainColumn[] {
  const cols: MatrixRainColumn[] = [];
  for (let i = 0; i < count; i++) {
    const depth = i % 3 === 0 ? 0.96 : i % 3 === 1 ? 0.65 : 0.4;
    cols.push({
      x: (i + 0.5) / count,
      y: (((i * 37) % 140) - 35) / 100,
      speed: (0.16 + ((i * 17) % 14) * 0.016) * depth,
      length: 6 + (i % 7),
      depth,
      seed: i * 29 + 11,
    });
  }
  return cols;
}

export function stepMatrixColumns(cols: MatrixRainColumn[], dt: number): MatrixRainColumn[] {
  const safeDt = clamp(dt, 0.001, 0.05);
  return cols.map((col, idx) => {
    let ny = col.y + col.speed * safeDt;
    if (ny - col.length * 0.036 > 0.72) {
      ny = -0.08 - ((idx * 11) % 24) / 100;
    }
    return { ...col, y: ny };
  });
}

export function createCyberPackets(count = 10): CyberPacket[] {
  const lanes = [-1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8];
  return Array.from({ length: count }, (_, idx) => ({
    id: idx + 1,
    laneX: lanes[idx % lanes.length],
    z: 0.25 + ((idx * 0.37) % 3.1),
    speed: 0.55 + (idx % 4) * 0.22,
    length: 0.22 + (idx % 3) * 0.1,
    pulsePhase: idx * 1.1,
  }));
}

export function stepCyberPackets(
  packets: CyberPacket[],
  dt: number,
  boost = 1,
): CyberPacket[] {
  const safeDt = clamp(dt, 0.001, 0.05);
  return packets.map((p) => {
    let nz = p.z - p.speed * boost * safeDt;
    if (nz < 0.12) {
      nz = 3.4;
    }
    return {
      ...p,
      z: nz,
      pulsePhase: p.pulsePhase + safeDt * 4.2,
    };
  });
}
