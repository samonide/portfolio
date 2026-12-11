import {
  CUBE_EDGES,
  CUBE_VERTICES,
  MATRIX_GLYPHS,
  OCTA_EDGES,
  OCTA_VERTICES,
  generateCyberSkyline,
  project3DPoint,
  rotate3DPoint,
  stepCyberPackets,
  stepMatrixColumns,
  type CyberPacket,
  type MatrixRainColumn,
} from '../utils/matrixSceneEngine';
import {
  clamp,
  hexWithAlpha,
  stepRipples,
  stepSkyInkStrokes,
  type InkStroke,
  type RippleWave,
} from '../utils/sumiArtworkEngine';

const CYBER_SKYLINE = generateCyberSkyline();

export interface MatrixSceneRenderArgs {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  waterY: number;
  dt: number;
  timeSec: number;
  prefersReducedMotion: boolean;
  ensoPulse: number;
  pointer: { active: boolean; down: boolean; x: number; y: number; vx: number; vy: number };
  smoothPointer: { x: number; y: number };
  matrixCols: MatrixRainColumn[];
  cyberPackets: CyberPacket[];
  ripples: RippleWave[];
  skyStrokes: InkStroke[];
}

export interface MatrixSceneStepOutput {
  matrixCols: MatrixRainColumn[];
  cyberPackets: CyberPacket[];
  ripples: RippleWave[];
  skyStrokes: InkStroke[];
}

/**
 * Renders the bespoke Cyberpunk / Matrix Kernel Core interactive scene
 * replacing the Sumi-e sanctuary whenever Matrix mode is active.
 */
export function drawMatrixScene(args: MatrixSceneRenderArgs): MatrixSceneStepOutput {
  const {
    ctx,
    width,
    height,
    waterY,
    dt,
    timeSec,
    prefersReducedMotion,
    ensoPulse,
    pointer,
    smoothPointer,
  } = args;

  let { matrixCols, cyberPackets, ripples, skyStrokes } = args;

  const pxOffset = (smoothPointer.x - 0.5) * 30;
  const pyOffset = (smoothPointer.y - 0.5) * 16;

  // 1. Deep Obsidian Phosphor Sky Backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, waterY);
  skyGrad.addColorStop(0, '#010401');
  skyGrad.addColorStop(0.62, '#030B04');
  skyGrad.addColorStop(1, '#07220B');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Horizon atmospheric glow behind skyline
  const horizonGlow = ctx.createRadialGradient(
    width * 0.5 - pxOffset * 0.25,
    waterY,
    8,
    width * 0.5 - pxOffset * 0.25,
    waterY,
    width * 0.72,
  );
  horizonGlow.addColorStop(0, 'rgba(0, 255, 65, 0.22)');
  horizonGlow.addColorStop(0.5, 'rgba(0, 180, 45, 0.08)');
  horizonGlow.addColorStop(1, 'rgba(0, 255, 65, 0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 0, width, waterY + 20);

  // 2. Cascading Matrix Katakana / Binary Digital Rain Columns
  if (!prefersReducedMotion) {
    matrixCols = stepMatrixColumns(matrixCols, dt);
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const col of matrixCols) {
    const fontSize = Math.round(9 + col.depth * 5);
    ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
    const cx = col.x * width - pxOffset * (0.2 + col.depth * 0.35);

    for (let t = 0; t < col.length; t++) {
      const gy = (col.y - t * 0.036) * height;
      if (gy < -12 || gy > waterY + 6) continue;
      const gIdx =
        (col.seed + t * 5 + Math.floor(timeSec * (5 + col.depth * 6))) % MATRIX_GLYPHS.length;
      const glyph = MATRIX_GLYPHS[gIdx];
      const fade = (1 - t / col.length) * col.depth;

      if (t === 0) {
        ctx.fillStyle = `rgba(220, 255, 228, ${clamp(fade * 0.95, 0.15, 0.95).toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(0, 255, 65, ${clamp(fade * 0.62, 0.05, 0.68).toFixed(3)})`;
      }
      ctx.fillText(glyph, cx, gy);
    }
  }
  ctx.restore();

  // 3. Rotating 3D Wireframe Cyber Core (Dual Nested Cube + Octahedron + Orbiting HUD Ring)
  const coreX = width * 0.5 - pxOffset * 0.32;
  const coreY = height * 0.3 - pyOffset * 0.26;
  const coreScale = Math.min(width, height) * (width < 420 ? 0.135 : 0.145) * (1 + ensoPulse * 0.16);

  // Core radial phosphor aura
  const coreAura = ctx.createRadialGradient(coreX, coreY, coreScale * 0.2, coreX, coreY, coreScale * 2.4);
  coreAura.addColorStop(0, hexWithAlpha('#00FF41', 0.28 + ensoPulse * 0.22));
  coreAura.addColorStop(0.5, hexWithAlpha('#00FF41', 0.07 + ensoPulse * 0.08));
  coreAura.addColorStop(1, 'rgba(0, 255, 65, 0)');
  ctx.fillStyle = coreAura;
  ctx.beginPath();
  ctx.arc(coreX, coreY, coreScale * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting HUD target rings & ticks
  ctx.save();
  ctx.translate(coreX, coreY);
  const hudRadius = coreScale * 1.56 + ensoPulse * 14;
  ctx.strokeStyle = hexWithAlpha('#00FF41', 0.26 + ensoPulse * 0.35);
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, hudRadius, timeSec * 0.35, timeSec * 0.35 + Math.PI * 1.65);
  ctx.stroke();
  ctx.setLineDash([]);

  // Outer precision brackets
  ctx.strokeStyle = hexWithAlpha('#7DFF9E', 0.55 + ensoPulse * 0.3);
  ctx.lineWidth = 1.4;
  for (let b = 0; b < 4; b++) {
    const angle = b * (Math.PI / 2) + Math.PI / 4 - timeSec * 0.18;
    ctx.beginPath();
    ctx.arc(0, 0, hudRadius + 9, angle - 0.18, angle + 0.18);
    ctx.stroke();
  }
  ctx.restore();

  const spinBoost = 1 + ensoPulse * 2.4;
  const rotX = timeSec * 0.52 * spinBoost + (smoothPointer.y - 0.5) * 1.15;
  const rotY = timeSec * 0.78 * spinBoost + (smoothPointer.x - 0.5) * 1.35;
  const rotZ = timeSec * 0.25;

  // Outer rotating cube
  const cubeProj = CUBE_VERTICES.map((v) =>
    project3DPoint(rotate3DPoint(v, rotX, rotY, rotZ), coreX, coreY, coreScale),
  );
  ctx.save();
  for (const [a, b] of CUBE_EDGES) {
    const pa = cubeProj[a];
    const pb = cubeProj[b];
    const depthAlpha = clamp(((pa.depthScale + pb.depthScale) * 0.5 - 0.65) * 0.9, 0.22, 0.92);
    ctx.strokeStyle = hexWithAlpha('#00FF41', depthAlpha);
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
  // Glowing vertices
  for (const p of cubeProj) {
    ctx.fillStyle = '#D8FFE0';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2 * clamp(p.depthScale, 0.7, 1.3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner counter-rotating octahedron kernel
  const octaProj = OCTA_VERTICES.map((v) =>
    project3DPoint(rotate3DPoint(v, -rotX * 1.35, -rotY * 1.15, rotZ * 1.4), coreX, coreY, coreScale * 0.56),
  );
  for (const [a, b] of OCTA_EDGES) {
    const pa = octaProj[a];
    const pb = octaProj[b];
    ctx.strokeStyle = hexWithAlpha('#B8FFC8', 0.75);
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
  // Glowing kernel core center
  ctx.fillStyle = hexWithAlpha('#E4FFEA', 0.88);
  ctx.beginPath();
  ctx.arc(coreX, coreY, 3.8 + ensoPulse * 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. User-drawn Sky Circuit Vector Traces (orthogonal cyber laser traces)
  if (!prefersReducedMotion && !pointer.down) {
    skyStrokes = stepSkyInkStrokes(skyStrokes, dt);
  } else if (!prefersReducedMotion) {
    skyStrokes = stepSkyInkStrokes(skyStrokes, dt * 0.35);
  }
  if (skyStrokes.length > 0) {
    ctx.save();
    for (const stroke of skyStrokes) {
      for (let i = 1; i < stroke.points.length; i++) {
        const prev = stroke.points[i - 1];
        const curr = stroke.points[i];
        const x0 = prev.x * width;
        const y0 = prev.y * height;
        const x1 = curr.x * width;
        const y1 = curr.y * height;
        const alpha = clamp(curr.life * 0.85, 0, 0.9);
        // Right-angle PCB elbow routing
        ctx.strokeStyle = hexWithAlpha('#00FF41', alpha);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        if (i % 3 === 0) {
          ctx.fillStyle = hexWithAlpha('#D8FFE0', alpha);
          ctx.beginPath();
          ctx.arc(x1, y1, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // 5. Parallax Cyberpunk Megastructure Skyline (Far + Near layers)
  const drawTowerLayer = (layer: 'far' | 'near', parallaxScale: number) => {
    const isNear = layer === 'near';
    for (const b of CYBER_SKYLINE) {
      if (b.layer !== layer) continue;
      const bx = b.x * width - pxOffset * parallaxScale;
      const bw = b.w * width;
      const bh = b.h * height;
      const by = waterY - bh;

      // Tower monolith body
      ctx.fillStyle = isNear ? '#020903' : '#041206';
      ctx.fillRect(bx, by, bw, bh + 2);

      // Crisp emerald neon edge trim
      ctx.strokeStyle = isNear ? 'rgba(0, 255, 65, 0.48)' : 'rgba(0, 255, 65, 0.2)';
      ctx.lineWidth = isNear ? 1.1 : 0.8;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh);

      // Rooftop antenna spire + pulsing beacon
      if (b.hasSpire) {
        const sx = bx + bw * 0.5;
        const sy = by - b.spireHeight * height;
        ctx.strokeStyle = isNear ? 'rgba(0, 255, 65, 0.55)' : 'rgba(0, 255, 65, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, by);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        const blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * 3.8 + b.seed));
        ctx.fillStyle = hexWithAlpha('#00FF41', blink * (isNear ? 0.95 : 0.6));
        ctx.beginPath();
        ctx.arc(sx, sy, isNear ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lit data-center window matrix
      const padX = Math.max(3, bw * 0.14);
      const padY = Math.max(5, bh * 0.1);
      const cellW = (bw - padX * 2) / b.windowCols;
      const cellH = (bh - padY * 2) / b.windowRows;
      for (let r = 0; r < b.windowRows; r++) {
        for (let c = 0; c < b.windowCols; c++) {
          const hash = (b.seed + r * 13 + c * 7) % 11;
          if (hash < 4) continue;
          const flicker = hash === 9 ? 0.4 + 0.6 * Math.sin(timeSec * 5 + r + b.seed) : 1;
          ctx.fillStyle = hexWithAlpha(
            '#00FF41',
            (isNear ? 0.34 : 0.18) * flicker,
          );
          ctx.fillRect(
            bx + padX + c * cellW + 1,
            by + padY + r * cellH + 1,
            Math.max(2, cellW - 3),
            Math.max(1.5, cellH * 0.42),
          );
        }
      }

      // Vertical glowing cyber-kanji hologram sign on foreground towers
      if (isNear && b.signKanji) {
        ctx.save();
        const signX = bx + bw * 0.5;
        const signTop = by + 12;
        ctx.font = '700 10px "Noto Serif JP", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(205, 255, 215, 0.88)';
        for (let k = 0; k < b.signKanji.length; k++) {
          ctx.fillText(b.signKanji[k], signX, signTop + k * 13);
        }
        ctx.restore();
      }
    }
  };

  drawTowerLayer('far', 0.45);
  drawTowerLayer('near', 0.95);

  // 6. Perspective Neon Cyber-Grid Floor (Below Horizon)
  const floorGrad = ctx.createLinearGradient(0, waterY, 0, height);
  floorGrad.addColorStop(0, '#041607');
  floorGrad.addColorStop(0.38, '#020B03');
  floorGrad.addColorStop(1, '#010401');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, waterY, width, height - waterY);

  const vanishX = width * 0.5 - pxOffset * 0.55;
  const floorH = height - waterY;

  // Perspective radial grid lanes
  ctx.save();
  const laneCount = 14;
  for (let i = -laneCount; i <= laneCount; i++) {
    const bottomX = vanishX + i * (width * 0.125);
    const centerFactor = Math.max(0.14, 1 - Math.abs(i) / (laneCount + 2));
    ctx.strokeStyle = hexWithAlpha('#00FF41', 0.32 * centerFactor);
    ctx.lineWidth = i === 0 ? 1.3 : 0.95;
    ctx.beginPath();
    ctx.moveTo(vanishX + i * 3, waterY);
    ctx.lineTo(bottomX, height);
    ctx.stroke();
  }

  // Animated scrolling horizontal perspective depth lines
  const speedScroll = prefersReducedMotion ? 0 : (timeSec * 0.72) % 1;
  const rows = 11;
  for (let r = 0; r < rows; r++) {
    const t = (r + speedScroll) / rows;
    const perspY = waterY + t * t * floorH;
    const alpha = 0.08 + t * 0.38;
    ctx.strokeStyle = hexWithAlpha('#00FF41', alpha);
    ctx.lineWidth = 0.75 + t * 0.9;
    ctx.beginPath();
    ctx.moveTo(0, perspY);
    ctx.lineTo(width, perspY);
    ctx.stroke();
  }

  // Horizon laser beam line
  ctx.strokeStyle = 'rgba(0, 255, 65, 0.78)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  ctx.lineTo(width, waterY);
  ctx.stroke();
  ctx.restore();

  // 7. Streaming Glowing Data-Packets along Perspective Lanes
  if (!prefersReducedMotion) {
    cyberPackets = stepCyberPackets(cyberPackets, dt, 1 + ensoPulse * 1.4);
  }
  ctx.save();
  for (const pkt of cyberPackets) {
    const zNear = Math.max(0.12, pkt.z - pkt.length);
    const zFar = pkt.z;
    const tNear = clamp(1 / (zNear * 1.15), 0, 1.2);
    const tFar = clamp(1 / (zFar * 1.15), 0, 1.2);

    const y1 = waterY + clamp(tNear * tNear, 0, 1.05) * floorH;
    const y0 = waterY + clamp(tFar * tFar, 0, 1.05) * floorH;
    const x1 = vanishX + pkt.laneX * (width * 0.24) * tNear;
    const x0 = vanishX + pkt.laneX * (width * 0.24) * tFar;

    ctx.strokeStyle = hexWithAlpha('#00FF41', 0.82);
    ctx.lineWidth = clamp(1.2 + tNear * 2.4, 1.2, 3.6);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Bright phosphor packet head
    ctx.fillStyle = '#E6FFEB';
    ctx.beginPath();
    ctx.arc(x1, y1, clamp(1.5 + tNear * 1.8, 1.4, 3.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 8. Expanding EMP Shockwave Ripples on Grid Floor
  if (!prefersReducedMotion) {
    ripples = stepRipples(ripples, dt);
  }
  for (const wave of ripples) {
    const rx = wave.radius * width;
    const ry = rx * 0.3;
    const wx = wave.x * width;
    const wy = wave.y * height;

    // Hexagonal cyber pulse ring
    ctx.save();
    ctx.strokeStyle = hexWithAlpha('#00FF41', wave.alpha * 0.92);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let s = 0; s <= 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const hx = wx + Math.cos(a) * rx;
      const hy = wy + Math.sin(a) * ry;
      if (s === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 9. Interactive Cursor HUD Targeting Reticle inside Artwork
  if (!prefersReducedMotion && pointer.active) {
    const mx = pointer.x * width;
    const my = pointer.y * height;
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 255, 65, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mx, my, 12, 0, Math.PI * 2);
    ctx.moveTo(mx - 18, my);
    ctx.lineTo(mx - 7, my);
    ctx.moveTo(mx + 7, my);
    ctx.lineTo(mx + 18, my);
    ctx.moveTo(mx, my - 18);
    ctx.lineTo(mx, my - 7);
    ctx.moveTo(mx, my + 7);
    ctx.lineTo(mx, my + 18);
    ctx.stroke();

    // Subtle telemetry link line from pointer to 3D cyber core
    ctx.strokeStyle = 'rgba(0, 255, 65, 0.16)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(coreX, coreY);
    ctx.stroke();
    ctx.restore();
  }

  return { matrixCols, cyberPackets, ripples, skyStrokes };
}
