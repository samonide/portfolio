import { useEffect, type RefObject } from 'react';
import {
  clamp,
  computeBambooBend,
  generateMountainRidge,
  hexWithAlpha,
  lerp,
  lerpHexColor,
  lerpRgbaColor,
  spawnRipple,
  stepKoiFish,
  stepRain,
  stepRipples,
  stepSkyInkStrokes,
  type BambooStalk,
  type DriftParticle,
  type InkBird,
  type InkStroke,
  type KoiFish,
  type Raindrop,
  type RippleWave,
} from '../utils/sumiArtworkEngine';
import type { CyberPacket, MatrixRainColumn } from '../utils/matrixSceneEngine';
import { drawMatrixScene } from './drawMatrixArtwork';

export interface LivingSumiState {
  nightFactor: number;
  ensoPulse: number;
  pointer: { active: boolean; down: boolean; x: number; y: number; vx: number; vy: number };
  smoothPointer: { x: number; y: number };
  koi: KoiFish[];
  ripples: RippleWave[];
  bamboo: BambooStalk[];
  particles: DriftParticle[];
  birds: InkBird[];
  rain: Raindrop[];
  skyStrokes: InkStroke[];
  matrixCols: MatrixRainColumn[];
  cyberPackets: CyberPacket[];
  activeStrokeId: number | null;
  nextId: number;
  lastHoverRippleAt: number;
}

interface LivingSumiCanvasArgs {
  containerRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  stateRef: RefObject<LivingSumiState>;
  themeRef: RefObject<'light' | 'dark'>;
  matrixModeRef: RefObject<boolean>;
  accentHexRef: RefObject<string | null>;
  isMobileRef: RefObject<boolean>;
  kickRenderRef: RefObject<((durationMs?: number) => void) | null>;
  isMobile: boolean;
}

export const WATER_LINE_Y = 0.635;

const FAR_MOUNTAIN = generateMountainRidge(0.9, 0.44, 0.13, 56);
const MID_MOUNTAIN = generateMountainRidge(2.7, 0.52, 0.11, 56);
const NEAR_MOUNTAIN = generateMountainRidge(4.4, 0.59, 0.065, 48);

// Deterministic constellation stars visible in Sumi Night / Matrix mode
const NIGHT_STARS = Array.from({ length: 30 }, (_, i) => ({
  x: ((i * 37.3 + 11) % 96) / 100 + 0.02,
  y: ((i * 23.7 + 7) % 44) / 100 + 0.03,
  r: 0.7 + (i % 3) * 0.45,
  twinkleOffset: i * 0.9,
}));

export function useLivingSumiCanvas({
  containerRef,
  canvasRef,
  stateRef,
  themeRef,
  matrixModeRef,
  accentHexRef,
  isMobileRef,
  kickRenderRef,
  isMobile,
}: LivingSumiCanvasArgs): void {
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let lastTs = performance.now();
    let lastDrawTs = 0;
    let lastDatasetSyncTs = 0;
    let burstUntil = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const maxDpr = isMobileRef.current ? 1.25 : 1.5;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (isMobileRef.current) {
        kickRenderRef.current?.(0);
      }
    });
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) kickRenderRef.current?.(0);
      },
      { threshold: 0.01 },
    );
    io.observe(container);

    const drawMountainLayer = (
      points: { x: number; y: number }[],
      parallaxX: number,
      parallaxY: number,
      fillTop: string,
      fillBottom: string,
      waterY: number,
    ) => {
      const grad = ctx.createLinearGradient(0, waterY * 0.45, 0, waterY);
      grad.addColorStop(0, fillTop);
      grad.addColorStop(1, fillBottom);

      ctx.beginPath();
      ctx.moveTo(-40, waterY + 2);
      for (let i = 0; i < points.length; i++) {
        const px = points[i].x * (width + 80) - 40 + parallaxX;
        const py = points[i].y * height + parallaxY;
        if (i === 0) {
          ctx.lineTo(px, py);
        } else {
          const prevX = points[i - 1].x * (width + 80) - 40 + parallaxX;
          const prevY = points[i - 1].y * height + parallaxY;
          ctx.quadraticCurveTo(prevX, prevY, (prevX + px) * 0.5, (prevY + py) * 0.5);
        }
      }
      ctx.lineTo(width + 40, waterY + 2);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    };

    const drawTorii = (
      cx: number,
      baseY: number,
      scale: number,
      night: number,
      isReflection: boolean,
      timeSec: number,
      ripples: RippleWave[],
      accentDay: string,
      accentNight: string,
      matrix: boolean,
    ) => {
      ctx.save();
      const pillarH = 88 * scale;
      const pillarSpan = 56 * scale;
      const topBarW = 104 * scale;
      const lowerBarW = 84 * scale;

      const bodyColor = matrix
        ? isReflection
          ? 'rgba(0, 255, 65, 0.16)'
          : '#030D05'
        : isReflection
          ? lerpRgbaColor('#151B1C', '#E4EFEA', night, 0.2)
          : lerpHexColor('#151B1C', '#0C1214', night);
      const lacquerColor = matrix
        ? isReflection
          ? 'rgba(0, 255, 65, 0.34)'
          : '#00FF41'
        : isReflection
          ? lerpRgbaColor(accentDay, accentNight, night, 0.36)
          : lerpHexColor(accentDay, accentNight, night);

      if (isReflection) {
        ctx.translate(cx, baseY);
        const slices = 18;
        const sliceH = (pillarH * 0.88) / slices;
        for (let s = 0; s < slices; s++) {
          const sy = s * sliceH + 2;
          const normY = (baseY + sy) / height;
          let rippleOffset = Math.sin(timeSec * 2.4 + s * 0.72) * (1.4 + s * 0.14);

          for (const wave of ripples) {
            const dist = Math.hypot(cx / width - wave.x, normY - wave.y);
            if (Math.abs(dist - wave.radius) < 0.06) {
              rippleOffset += Math.sin((dist - wave.radius) * 85) * wave.alpha * 9.5;
            }
          }

          const fade = Math.max(0.06, 1 - s / slices);
          ctx.globalAlpha = fade * (0.48 + night * 0.14);

          ctx.fillStyle = bodyColor;
          ctx.fillRect(-pillarSpan * 0.5 + rippleOffset - 3 * scale, sy, 6 * scale, sliceH + 0.6);
          ctx.fillRect(pillarSpan * 0.5 + rippleOffset - 3 * scale, sy, 6 * scale, sliceH + 0.6);

          if (s >= 11 && s <= 12) {
            ctx.fillStyle = lacquerColor;
            ctx.fillRect(-lowerBarW * 0.5 + rippleOffset, sy, lowerBarW, sliceH + 0.5);
          }
          if (s >= 14 && s <= 16) {
            ctx.fillStyle = lacquerColor;
            ctx.fillRect(-topBarW * 0.5 + rippleOffset, sy, topBarW, sliceH + 0.5);
          }
        }
        ctx.restore();
        return;
      }

      ctx.translate(cx, baseY);

      if (night > 0.15 || matrix) {
        const glowColor = matrix ? '#00FF41' : accentNight;
        const glowStrength = matrix ? 0.28 : 0.2 * night;
        const glow = ctx.createRadialGradient(0, -pillarH * 0.6, 6, 0, -pillarH * 0.5, 95 * scale);
        glow.addColorStop(0, hexWithAlpha(glowColor, glowStrength));
        glow.addColorStop(1, hexWithAlpha(glowColor, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(-100 * scale, -130 * scale, 200 * scale, 135 * scale);
      }

      // Twin tapered pillars (Hashira)
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(-pillarSpan * 0.52, 2);
      ctx.lineTo(-pillarSpan * 0.48, -pillarH);
      ctx.lineTo(-pillarSpan * 0.37, -pillarH);
      ctx.lineTo(-pillarSpan * 0.4, 2);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(pillarSpan * 0.4, 2);
      ctx.lineTo(pillarSpan * 0.37, -pillarH);
      ctx.lineTo(pillarSpan * 0.48, -pillarH);
      ctx.lineTo(pillarSpan * 0.52, 2);
      ctx.closePath();
      ctx.fill();

      // Accent patina inner trim on pillars
      ctx.fillStyle = lacquerColor;
      ctx.fillRect(-pillarSpan * 0.46, -pillarH * 0.85, 2.2 * scale, pillarH * 0.78);
      ctx.fillRect(pillarSpan * 0.43, -pillarH * 0.85, 2.2 * scale, pillarH * 0.78);

      // Secondary tie beam (Nuki)
      ctx.fillStyle = lacquerColor;
      ctx.fillRect(-lowerBarW * 0.5, -pillarH * 0.76, lowerBarW, 6.2 * scale);

      // Central plaque (Gakuzuka)
      ctx.fillStyle = bodyColor;
      ctx.fillRect(-5.5 * scale, -pillarH * 0.96, 11 * scale, 17 * scale);
      ctx.fillStyle = matrix ? '#00FF41' : lerpHexColor('#B3822C', '#E0AD53', night);
      ctx.fillRect(-2.4 * scale, -pillarH * 0.91, 4.8 * scale, 9 * scale);

      // Upturned curved top lintel (Kasagi)
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(-topBarW * 0.54, -pillarH * 1.07);
      ctx.quadraticCurveTo(0, -pillarH * 0.93, topBarW * 0.54, -pillarH * 1.07);
      ctx.lineTo(topBarW * 0.49, -pillarH * 0.95);
      ctx.quadraticCurveTo(0, -pillarH * 0.85, -topBarW * 0.49, -pillarH * 0.95);
      ctx.closePath();
      ctx.fill();

      // Underside trim of Kasagi
      ctx.strokeStyle = lacquerColor;
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.moveTo(-topBarW * 0.48, -pillarH * 0.95);
      ctx.quadraticCurveTo(0, -pillarH * 0.86, topBarW * 0.48, -pillarH * 0.95);
      ctx.stroke();

      // Stone pedestal bases (Nemaki)
      ctx.fillStyle = matrix ? '#010602' : lerpHexColor('#101516', '#070A0B', night);
      ctx.fillRect(-pillarSpan * 0.56, -8 * scale, 12 * scale, 10 * scale);
      ctx.fillRect(pillarSpan * 0.36, -8 * scale, 12 * scale, 10 * scale);

      ctx.restore();
    };

    const drawWanderer = (
      x: number,
      y: number,
      scale: number,
      night: number,
      windForce: number,
      timeSec: number,
      accentDay: string,
      accentNight: string,
      matrix: boolean,
    ) => {
      ctx.save();
      ctx.translate(x, y);
      const cloakFlutter = Math.sin(timeSec * 3.1) * 3.5 + windForce * 18;

      ctx.fillStyle = matrix ? '#030C04' : lerpHexColor('#181F20', '#090D0E', night);
      ctx.beginPath();
      ctx.moveTo(-46 * scale, 6 * scale);
      ctx.quadraticCurveTo(-10 * scale, -6 * scale, 32 * scale, 2 * scale);
      ctx.lineTo(44 * scale, 9 * scale);
      ctx.lineTo(-48 * scale, 9 * scale);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = matrix ? '#010702' : lerpHexColor('#121718', '#06090A', night);
      ctx.beginPath();
      ctx.moveTo(-4 * scale, -24 * scale);
      ctx.quadraticCurveTo(5 * scale, -22 * scale, 8 * scale, -10 * scale);
      ctx.quadraticCurveTo(10 * scale + cloakFlutter * 0.7, -3 * scale, 12 * scale + cloakFlutter, 2 * scale);
      ctx.lineTo(-10 * scale + cloakFlutter * 0.25, 2 * scale);
      ctx.quadraticCurveTo(-11 * scale, -12 * scale, -4 * scale, -24 * scale);
      ctx.closePath();
      ctx.fill();

      // Accent sash / katana hilt glinting
      ctx.strokeStyle = matrix ? '#00FF41' : lerpHexColor(accentDay, accentNight, night);
      ctx.lineWidth = 1.9 * scale;
      ctx.beginPath();
      ctx.moveTo(-12 * scale, -11 * scale);
      ctx.lineTo(9 * scale, -16 * scale);
      ctx.stroke();

      // Conical kasa straw hat
      ctx.fillStyle = matrix ? '#041206' : lerpHexColor('#101516', '#162022', night);
      ctx.beginPath();
      ctx.moveTo(-14 * scale, -24 * scale);
      ctx.lineTo(0, -32 * scale);
      ctx.lineTo(14 * scale, -24 * scale);
      ctx.quadraticCurveTo(0, -21.5 * scale, -14 * scale, -24 * scale);
      ctx.closePath();
      ctx.fill();

      if (night > 0.2 || matrix) {
        ctx.strokeStyle = hexWithAlpha(matrix ? '#00FF41' : accentNight, matrix ? 0.85 : 0.55 * night);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-13 * scale, -24 * scale);
        ctx.lineTo(0, -32 * scale);
        ctx.lineTo(13 * scale, -24 * scale);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawKoi = (koi: KoiFish, night: number, matrix: boolean) => {
      const segs = koi.segments;
      if (segs.length < 3) return;

      ctx.save();
      const bodyFill = matrix
        ? 'rgba(0, 255, 65, 0.85)'
        : lerpRgbaColor(koi.bodyDay, koi.bodyNight, night, 0.86);
      const finFill = matrix
        ? 'rgba(158, 255, 181, 0.58)'
        : lerpRgbaColor(koi.finDay, koi.finNight, night, 0.56);

      const finAnchor = segs[2];
      const head = segs[0];
      const heading = Math.atan2(head.y - segs[1].y, head.x - segs[1].x);
      const finSpread = Math.sin(koi.phase * 1.1) * 0.25;

      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(finAnchor.x * width, finAnchor.y * height);
        ctx.rotate(heading + dir * (1.1 + finSpread));
        ctx.fillStyle = finFill;
        ctx.beginPath();
        ctx.ellipse(5 * koi.size, 0, 7 * koi.size, 2.5 * koi.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = segs.length - 1; i >= 0; i--) {
        const s = segs[i];
        const t = i / (segs.length - 1);
        const radius = (Math.sin((1 - t * 0.85) * Math.PI) * 4.4 + 1.1) * koi.size;
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle dorsal shimmer dot on the head for clarity
      ctx.fillStyle = matrix
        ? 'rgba(220, 255, 228, 0.8)'
        : lerpRgbaColor(koi.finDay, koi.finNight, night, 0.72);
      ctx.beginPath();
      ctx.arc(segs[1].x * width, segs[1].y * height, 1.55 * koi.size, 0, Math.PI * 2);
      ctx.fill();

      const tail = segs[segs.length - 1];
      const beforeTail = segs[segs.length - 2];
      const tailAngle = Math.atan2(tail.y - beforeTail.y, tail.x - beforeTail.x);
      ctx.save();
      ctx.translate(tail.x * width, tail.y * height);
      ctx.rotate(tailAngle);
      ctx.fillStyle = finFill;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(8 * koi.size, -6 * koi.size, 12 * koi.size, -3 * koi.size);
      ctx.quadraticCurveTo(7 * koi.size, 0, 12 * koi.size, 3 * koi.size);
      ctx.quadraticCurveTo(8 * koi.size, 6 * koi.size, 0, 0);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    };

    const drawBamboo = (stalk: BambooStalk, night: number, matrix: boolean) => {
      const startX = stalk.baseX * width;
      const startY = height * 1.03;
      const totalH = stalk.height * height;
      const tipShift = stalk.bend * width * 0.95;

      const stemColor = matrix
        ? 'rgba(0, 143, 35, 0.75)'
        : lerpRgbaColor('#182120', '#293536', night, 0.84);
      const leafColor = matrix
        ? 'rgba(0, 255, 65, 0.42)'
        : lerpRgbaColor('#16211F', '#2F3F40', night, 0.78);

      ctx.save();
      let prevX = startX;
      let prevY = startY;

      for (let n = 1; n <= stalk.nodes; n++) {
        const t = n / stalk.nodes;
        const currX = startX + tipShift * t * t;
        const currY = startY - totalH * t;
        const segW = stalk.thickness * (1 - t * 0.45);

        ctx.strokeStyle = stemColor;
        ctx.lineWidth = segW;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(currX, currY);
        ctx.stroke();

        ctx.strokeStyle = matrix
          ? 'rgba(0, 255, 65, 0.55)'
          : lerpRgbaColor('#0E1414', '#465B5B', night, 0.65);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(currX - segW * 0.85, currY);
        ctx.lineTo(currX + segW * 0.85, currY);
        ctx.stroke();

        if (n >= 2) {
          const dir = stalk.side === 'left' ? 1 : -1;
          const leafCount = n === stalk.nodes ? 3 : 2;
          for (let l = 0; l < leafCount; l++) {
            const angle =
              (dir === 1 ? -0.35 : Math.PI + 0.35) +
              dir * (l * 0.34 - 0.15) +
              stalk.bend * 1.6;
            const leafLen = (18 + ((n + l) % 3) * 7) * (1 - t * 0.18);
            ctx.save();
            ctx.translate(currX, currY);
            ctx.rotate(angle);
            ctx.fillStyle = leafColor;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(leafLen * 0.45, -3.2, leafLen, 0);
            ctx.quadraticCurveTo(leafLen * 0.45, 2.8, 0, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }

        prevX = currX;
        prevY = currY;
      }
      ctx.restore();
    };

    const drawEnso = (
      cx: number,
      cy: number,
      radius: number,
      night: number,
      timeSec: number,
      pulse: number,
      matrix: boolean,
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(timeSec * 0.32) * 0.08 - 0.55);

      const ensoRadius = radius + pulse * 16;
      const steps = 48;
      const arcSpan = Math.PI * 1.82;
      const overlap = 0.018;

      ctx.lineCap = 'butt';
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const a0 = t0 * arcSpan;
        const a1 = t1 * arcSpan + overlap;
        const bristle = Math.sin(t0 * Math.PI) * (5.2 + pulse * 2.5) + 0.9;
        const dryFade = t0 > 0.72 ? (1 - t0) / 0.28 : 1;

        ctx.strokeStyle = matrix
          ? hexWithAlpha('#00FF41', (0.42 + pulse * 0.3) * dryFade)
          : lerpRgbaColor('#151D1E', '#E7F3F0', night, (0.26 + pulse * 0.24) * dryFade);
        ctx.lineWidth = bristle;
        ctx.beginPath();
        ctx.arc(0, 0, ensoRadius, a0, a1);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawSkyStrokes = (
      strokes: InkStroke[],
      night: number,
      accentDay: string,
      accentNight: string,
      matrix: boolean,
    ) => {
      if (strokes.length === 0) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const stroke of strokes) {
        for (let i = 1; i < stroke.points.length; i++) {
          const prev = stroke.points[i - 1];
          const curr = stroke.points[i];
          const alpha = clamp(curr.life * (night > 0.5 || matrix ? 0.56 : 0.42), 0, 0.72);
          ctx.strokeStyle = matrix
            ? hexWithAlpha('#00FF41', alpha)
            : curr.accent
              ? lerpRgbaColor(accentDay, accentNight, night, alpha)
              : lerpRgbaColor('#161D1E', '#DCEAE6', night, alpha * 0.85);
          ctx.lineWidth = curr.width * (0.45 + curr.life * 0.65);
          ctx.beginPath();
          ctx.moveTo(prev.x * width, prev.y * height);
          ctx.lineTo(curr.x * width, curr.y * height);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      const mobile = isMobileRef.current;

      if (!isVisible) return;
      if (document.hidden) {
        if (!prefersReducedMotion && !mobile) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
        return;
      }

      const minInterval = mobile ? 40 : 32;
      if (lastDrawTs > 0 && now - lastDrawTs < minInterval && (!mobile || now < burstUntil)) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = clamp((now - lastTs) / 1000, 0.001, 0.05);
      lastTs = now;
      lastDrawTs = now;

      const timeSec = now * 0.001;
      const st = stateRef.current;
      const matrix = matrixModeRef.current;
      const customAccent = accentHexRef.current;
      const accentDay = customAccent ?? '#0B6E5E';
      const accentNight = customAccent ?? '#2DD4B5';

      const targetNight = matrix || themeRef.current === 'dark' ? 1 : 0;
      st.nightFactor = lerp(st.nightFactor, targetNight, 1 - Math.exp(-dt * 9.5));
      if (Math.abs(st.nightFactor - targetNight) < 0.002) st.nightFactor = targetNight;

      st.ensoPulse = Math.max(0, st.ensoPulse - dt * 1.45);

      const targetPx = st.pointer.active ? st.pointer.x : 0.5 + Math.sin(timeSec * 0.45) * 0.04;
      const targetPy = st.pointer.active ? st.pointer.y : 0.44 + Math.cos(timeSec * 0.35) * 0.03;
      st.smoothPointer.x = lerp(st.smoothPointer.x, targetPx, 1 - Math.exp(-dt * 7));
      st.smoothPointer.y = lerp(st.smoothPointer.y, targetPy, 1 - Math.exp(-dt * 7));
      st.pointer.vx *= Math.exp(-dt * 8);
      st.pointer.vy *= Math.exp(-dt * 8);

      const pxOffset = (st.smoothPointer.x - 0.5) * 26;
      const pyOffset = (st.smoothPointer.y - 0.5) * 14;
      const night = st.nightFactor;
      const waterY = height * WATER_LINE_Y;

      // Bespoke Cyberpunk / Matrix Kernel Core Scene replaces the Sumi-e sanctuary in Matrix mode
      if (matrix) {
        const nextMatrix = drawMatrixScene({
          ctx,
          width,
          height,
          waterY,
          dt,
          timeSec,
          prefersReducedMotion,
          ensoPulse: st.ensoPulse,
          pointer: st.pointer,
          smoothPointer: st.smoothPointer,
          matrixCols: st.matrixCols,
          cyberPackets: st.cyberPackets,
          ripples: st.ripples,
          skyStrokes: st.skyStrokes,
        });
        st.matrixCols = nextMatrix.matrixCols;
        st.cyberPackets = nextMatrix.cyberPackets;
        st.ripples = nextMatrix.ripples;
        st.skyStrokes = nextMatrix.skyStrokes;

        if (!prefersReducedMotion) {
          if (!mobile) {
            rafId = window.requestAnimationFrame(renderFrame);
          } else if (now < burstUntil || st.pointer.down) {
            rafId = window.requestAnimationFrame(renderFrame);
          }
        }
        return;
      }

      // 1. Sky Canvas (Subtle Rain-Washed Echizen Porcelain / Obsidian Night)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, waterY);
      if (matrix) {
        skyGrad.addColorStop(0, '#020502');
        skyGrad.addColorStop(0.58, '#040C04');
        skyGrad.addColorStop(1, '#081909');
      } else {
        skyGrad.addColorStop(0, lerpHexColor('#F2F5F4', '#06090B', night));
        skyGrad.addColorStop(0.58, lerpHexColor('#E8EEEC', '#0C1317', night));
        skyGrad.addColorStop(1, lerpHexColor('#DCE4E2', '#122124', night));
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle constellations
      if (night > 0.08 || matrix) {
        for (const star of NIGHT_STARS) {
          const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 2.1 + star.twinkleOffset);
          ctx.fillStyle = hexWithAlpha(
            matrix ? '#00FF41' : '#EBF5F2',
            (matrix ? 0.65 : night * 0.55) * twinkle,
          );
          ctx.beginPath();
          ctx.arc(star.x * width - pxOffset * 0.15, star.y * height - pyOffset * 0.12, star.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Celestial Disc (Sun / Moon / Matrix Core)
      const isNarrow = width < 420;
      const sunX = width * (isNarrow ? 0.67 : 0.62) - pxOffset * 0.35;
      const sunY = height * (isNarrow ? 0.27 : 0.23) - pyOffset * 0.3;
      const sunRadius = Math.min(width, height) * (isNarrow ? 0.076 : 0.085);

      const haloGrad = ctx.createRadialGradient(sunX, sunY, sunRadius * 0.4, sunX, sunY, sunRadius * (2.6 + night * 1.5));
      if (matrix) {
        haloGrad.addColorStop(0, hexWithAlpha('#00FF41', 0.44 + st.ensoPulse * 0.2));
        haloGrad.addColorStop(0.55, hexWithAlpha('#00FF41', 0.12));
        haloGrad.addColorStop(1, 'rgba(0, 255, 65, 0)');
      } else {
        haloGrad.addColorStop(0, lerpRgbaColor(accentDay, accentNight, night, 0.16 + night * 0.3 + st.ensoPulse * 0.18));
        haloGrad.addColorStop(0.55, lerpRgbaColor(accentDay, accentNight, night, 0.045 + night * 0.11));
        haloGrad.addColorStop(1, hexWithAlpha(accentDay, 0));
      }
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius * (2.6 + night * 1.5), 0, Math.PI * 2);
      ctx.fill();

      drawEnso(sunX, sunY, sunRadius * 1.52, night, timeSec, st.ensoPulse, matrix);

      const discGrad = ctx.createRadialGradient(
        sunX - sunRadius * 0.2,
        sunY - sunRadius * 0.2,
        sunRadius * 0.1,
        sunX,
        sunY,
        sunRadius,
      );
      if (matrix) {
        discGrad.addColorStop(0, '#7DFF9E');
        discGrad.addColorStop(1, '#009926');
      } else if (customAccent) {
        discGrad.addColorStop(0, lerpHexColor(customAccent, '#FFFFFF', 0.22));
        discGrad.addColorStop(1, customAccent);
      } else {
        discGrad.addColorStop(0, lerpHexColor('#16917C', '#6BF0D8', night));
        discGrad.addColorStop(1, lerpHexColor('#085548', '#159A82', night));
      }
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle kintsugi / matrix eclipse ring
      ctx.strokeStyle = matrix
        ? hexWithAlpha('#00FF41', 0.65 + st.ensoPulse * 0.25)
        : lerpRgbaColor('#B3822C', '#E0AD53', night, 0.34 + st.ensoPulse * 0.35);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius * 1.07, -0.4, Math.PI * 1.15);
      ctx.stroke();

      // User-painted live dissolving sky ink calligraphy
      if (!prefersReducedMotion && !st.pointer.down) {
        st.skyStrokes = stepSkyInkStrokes(st.skyStrokes, dt);
      } else if (!prefersReducedMotion) {
        st.skyStrokes = stepSkyInkStrokes(st.skyStrokes, dt * 0.35);
      }
      drawSkyStrokes(st.skyStrokes, night, accentDay, accentNight, matrix);

      // 3. Drifting Ink Birds
      if (!prefersReducedMotion) {
        const birdBoost = 1 + st.ensoPulse * 1.9;
        for (const bird of st.birds) {
          bird.x += bird.speed * birdBoost * dt;
          bird.flapPhase += dt * (5.2 + st.ensoPulse * 4);
          if (bird.x > 1.12) bird.x = -0.1;
        }
      }
      const birdAlpha = matrix ? 0.55 : lerp(0.56, 0.24, night);
      ctx.strokeStyle = matrix
        ? hexWithAlpha('#00FF41', birdAlpha)
        : lerpRgbaColor('#182021', '#D4E4E0', night, birdAlpha);
      for (const bird of st.birds) {
        const bx = bird.x * width - pxOffset * 0.45;
        const by = bird.y * height + Math.sin(bird.flapPhase * 0.5) * 4 - pyOffset * 0.25;
        const wingY = Math.sin(bird.flapPhase) * 4.5 * bird.scale;
        const span = 10 * bird.scale;
        ctx.lineWidth = 1.5 * bird.scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - span, by + wingY);
        ctx.quadraticCurveTo(bx - span * 0.4, by - 3 * bird.scale, bx, by);
        ctx.quadraticCurveTo(bx + span * 0.4, by - 3 * bird.scale, bx + span, by + wingY);
        ctx.stroke();
      }

      // 4. Three Sumi-e Parallax Mountain Ranges
      drawMountainLayer(
        FAR_MOUNTAIN,
        -pxOffset * 0.35,
        -pyOffset * 0.25,
        matrix ? 'rgba(0, 140, 38, 0.28)' : lerpRgbaColor('#576564', '#223134', night, 0.4),
        matrix ? 'rgba(2, 16, 5, 0.18)' : lerpRgbaColor('#D7E0DD', '#111B1E', night, 0.14),
        waterY,
      );

      const mistShift = Math.sin(timeSec * 0.35) * 24;
      const mistGrad1 = ctx.createLinearGradient(0, waterY * 0.65, 0, waterY);
      mistGrad1.addColorStop(0, matrix ? 'rgba(0, 255, 65, 0)' : lerpRgbaColor('#F7F9F8', '#101A1D', night, 0));
      mistGrad1.addColorStop(0.5, matrix ? 'rgba(0, 255, 65, 0.11)' : lerpRgbaColor('#F7F9F8', '#17282C', night, 0.48));
      mistGrad1.addColorStop(1, matrix ? 'rgba(0, 255, 65, 0)' : lerpRgbaColor('#F7F9F8', '#101A1D', night, 0));
      ctx.fillStyle = mistGrad1;
      ctx.fillRect(mistShift - 30, waterY * 0.62, width + 60, waterY * 0.36);

      drawMountainLayer(
        MID_MOUNTAIN,
        -pxOffset * 0.72,
        -pyOffset * 0.45,
        matrix ? 'rgba(4, 34, 11, 0.85)' : lerpRgbaColor('#283334', '#142024', night, 0.78),
        matrix ? 'rgba(2, 14, 4, 0.35)' : lerpRgbaColor('#83918F', '#0A1114', night, 0.3),
        waterY,
      );

      drawMountainLayer(
        NEAR_MOUNTAIN,
        -pxOffset * 1.05,
        -pyOffset * 0.55,
        matrix ? 'rgba(2, 16, 5, 0.94)' : lerpRgbaColor('#151C1D', '#0A1012', night, 0.9),
        matrix ? 'rgba(1, 8, 2, 0.86)' : lerpRgbaColor('#242E2F', '#060A0C', night, 0.76),
        waterY,
      );

      // 5. Mirror Lake Surface
      const waterGrad = ctx.createLinearGradient(0, waterY, 0, height);
      if (matrix) {
        waterGrad.addColorStop(0, '#041206');
        waterGrad.addColorStop(0.42, '#020A03');
        waterGrad.addColorStop(1, '#010502');
      } else {
        waterGrad.addColorStop(0, lerpHexColor('#DCE4E2', '#0B1215', night));
        waterGrad.addColorStop(0.42, lerpHexColor('#E8EEEC', '#080E10', night));
        waterGrad.addColorStop(1, lerpHexColor('#D3DDD9', '#040709', night));
      }
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterY, width, height - waterY);

      // Celestial shimmering reflection column on water
      for (let i = 0; i < 12; i++) {
        const wy = waterY + 6 + i * ((height - waterY - 12) / 12);
        const shimmerW = Math.max(8, sunRadius * (1.5 - i * 0.1)) + Math.sin(timeSec * 2.5 + i) * 7;
        const shimmerX = sunX + Math.sin(timeSec * 1.9 + i * 0.8) * 5;
        ctx.fillStyle = matrix
          ? hexWithAlpha('#00FF41', 0.36 * (1 - i / 13))
          : lerpRgbaColor(accentDay, accentNight, night, (0.2 + night * 0.25) * (1 - i / 13));
        ctx.fillRect(shimmerX - shimmerW * 0.5, wy, shimmerW, 2.2);
      }

      // Horizon hairline
      ctx.strokeStyle = matrix
        ? 'rgba(0, 255, 65, 0.34)'
        : lerpRgbaColor('#172021', accentNight, night, 0.2);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.lineTo(width, waterY);
      ctx.stroke();

      // 6. Articulated Swimming Koi Fish (6 distinct Zenith/Rokusho koi)
      if (!prefersReducedMotion) {
        st.koi = st.koi.map((fish) => stepKoiFish(fish, dt, st.pointer, WATER_LINE_Y, false));
      }
      for (const fish of st.koi) {
        drawKoi(fish, night, matrix);
      }

      // Periodically sync normalized koi positions to dataset for deterministic testing (zero visual footprint)
      if (now - lastDatasetSyncTs > 250 || lastDatasetSyncTs === 0) {
        lastDatasetSyncTs = now;
        canvas.dataset.koiHeads = st.koi
          .map((k) => `${k.schemeId}:${k.x.toFixed(3)},${k.y.toFixed(3)}`)
          .join(';');
      }

      // 7. Constant Rain stepping & natural water-surface splash ripple spawning
      if (!prefersReducedMotion) {
        const res = stepRain(st.rain, dt, WATER_LINE_Y);
        st.rain = res.drops;
        for (const sp of res.splashes) {
          if (st.ripples.length < 22) {
            st.ripples.push(spawnRipple(st.nextId++, sp.x, sp.y, false, 0.11));
          }
        }
      }

      // 8. Torii Gate Reflection + Standing Torii Gate + Lone Wanderer
      const toriiScale = clamp(width / 430, 0.72, 1.15);
      const toriiX = width * 0.58 - pxOffset * 0.52;
      const toriiBaseY = waterY + 4;

      if (!prefersReducedMotion) {
        st.ripples = stepRipples(st.ripples, dt);
      }

      drawTorii(toriiX, toriiBaseY + 2, toriiScale, night, true, timeSec, st.ripples, accentDay, accentNight, matrix);
      drawTorii(toriiX, toriiBaseY, toriiScale, night, false, timeSec, st.ripples, accentDay, accentNight, matrix);

      drawWanderer(
        width * 0.27 - pxOffset * 0.75,
        waterY + 12,
        toriiScale * 0.92,
        night,
        st.pointer.vx - 0.1,
        timeSec,
        accentDay,
        accentNight,
        matrix,
      );

      // 9. Concentric Zen Water Ripples
      for (const wave of st.ripples) {
        const rx = wave.radius * width;
        const ry = rx * 0.28;
        ctx.strokeStyle = matrix
          ? hexWithAlpha('#00FF41', wave.alpha * (wave.accent ? 0.9 : 0.52))
          : wave.accent
            ? lerpRgbaColor(accentDay, accentNight, night, wave.alpha * 0.85)
            : lerpRgbaColor('#192223', '#D9ECE8', night, wave.alpha * 0.55);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(wave.x * width, wave.y * height, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (rx > 14) {
          ctx.strokeStyle = matrix
            ? hexWithAlpha('#00FF41', wave.alpha * 0.32)
            : lerpRgbaColor('#192223', accentNight, night, wave.alpha * 0.3);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(wave.x * width, wave.y * height, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 10. Constant Diagonal Sumi-e Rainfall Overlay (turns Matrix green in cyberpunk mode)
      ctx.save();
      ctx.lineCap = 'round';
      for (const d of st.rain) {
        const x0 = d.x * width;
        const y0 = d.y * height;
        const x1 = x0 + d.vx * d.length * width * 0.95;
        const y1 = y0 + d.length * height;
        ctx.strokeStyle = matrix
          ? hexWithAlpha('#00FF41', d.alpha * 1.15)
          : lerpRgbaColor('#283C3A', '#9DEEE0', night, d.alpha * (0.8 + night * 0.2));
        ctx.lineWidth = matrix ? 1.15 : 1;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.restore();

      // 11. Foreground Swaying Bamboo Grove
      if (!prefersReducedMotion) {
        st.bamboo = st.bamboo.map((stalk) =>
          computeBambooBend(stalk, timeSec, dt, st.pointer, 1.45),
        );
      }
      for (const stalk of st.bamboo) {
        drawBamboo(stalk, night, matrix);
      }

      // 12. Drifting Petals (Day) / Fireflies (Night) / Matrix Binary Motes (Matrix)
      for (let idx = 0; idx < st.particles.length; idx++) {
        const p = st.particles[idx];
        if (!prefersReducedMotion) {
          const swirlX = Math.sin(timeSec * 1.4 + p.phase) * 0.012;
          let pushVx = 0;
          let pushVy = 0;

          if (st.pointer.active) {
            const dx = p.x - st.pointer.x;
            const dy = p.y - st.pointer.y;
            const dist = Math.hypot(dx, dy);
            const influenceRadius = 0.24;
            if (dist < influenceRadius && dist > 0.001) {
              const strength = (1 - dist / influenceRadius) * 0.16;
              pushVx = (-dy / dist) * strength * 0.5 + st.pointer.vx * 0.7;
              pushVy = (dx / dist) * strength * 0.5 + st.pointer.vy * 0.7;
            }
          }

          const riseMode = !matrix && night > 0.5 ? 1 : 0;
          const verticalDrift = matrix
            ? Math.abs(p.vy) * 1.8
            : lerp(p.vy, -Math.abs(p.vy) * 1.15, riseMode);
          p.x += ((matrix ? 0 : p.vx + swirlX) + pushVx) * dt;
          p.y += (verticalDrift + pushVy) * dt;
          p.rotation += p.vRot * dt;

          if (p.x < -0.05) p.x = 1.05;
          if (p.x > 1.05) p.x = -0.05;
          if (p.y > 1.04) p.y = -0.04;
          if (p.y < -0.05) p.y = 1.03;
        }

        const px = p.x * width;
        const py = p.y * height;

        ctx.save();
        ctx.translate(px, py);

        if (matrix) {
          ctx.font = `600 ${Math.round(9 + p.size * 1.1)}px "JetBrains Mono", monospace`;
          ctx.fillStyle = hexWithAlpha('#00FF41', p.alpha * 0.95);
          ctx.fillText((idx + Math.floor(timeSec * 3)) % 2 === 0 ? '1' : '0', 0, 0);
        } else {
          ctx.rotate(p.rotation);
          if (night > 0.5) {
            ctx.fillStyle = hexWithAlpha(
              p.kind === 'ink' ? '#E6B24E' : accentNight,
              p.alpha * 0.88,
            );
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle =
              p.kind === 'ink'
                ? hexWithAlpha('#202B2C', p.alpha * 0.55)
                : hexWithAlpha(accentDay, p.alpha * 0.82);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 1.45, p.size * 0.58, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        if (!mobile) {
          rafId = window.requestAnimationFrame(renderFrame);
        } else if (now < burstUntil || st.pointer.down) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
      }
    };

    kickRenderRef.current = (durationMs = 0) => {
      const now = performance.now();
      burstUntil = Math.max(burstUntil, now + durationMs);
      lastDrawTs = 0;
      if (!rafId) {
        lastTs = now;
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (prefersReducedMotion || isMobile) {
      renderFrame(performance.now());
    } else {
      rafId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      kickRenderRef.current = null;
      ro.disconnect();
      io.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isMobile]);
}
