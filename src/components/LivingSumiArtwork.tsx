import { useEffect, useRef, useState } from 'react';
import { PROFILE } from '../data/samonideData';
import {
  clamp,
  computeBambooBend,
  createBambooGrove,
  createInitialBirds,
  createInitialKoi,
  createInitialParticles,
  generateMountainRidge,
  hexWithAlpha,
  lerp,
  lerpHexColor,
  lerpRgbaColor,
  spawnRipple,
  stepKoiFish,
  stepRipples,
  type BambooStalk,
  type DriftParticle,
  type InkBird,
  type KoiFish,
  type RippleWave,
} from '../utils/sumiArtworkEngine';

import { useIsMobile } from '../utils/useIsMobile';

interface LivingSumiArtworkProps {
  theme: 'light' | 'dark';
}

const WATER_LINE_Y = 0.635;

const FAR_MOUNTAIN = generateMountainRidge(0.9, 0.44, 0.13, 56);
const MID_MOUNTAIN = generateMountainRidge(2.7, 0.52, 0.11, 56);
const NEAR_MOUNTAIN = generateMountainRidge(4.4, 0.59, 0.065, 48);

// Deterministic constellation stars visible in Sumi Night mode
const NIGHT_STARS = Array.from({ length: 28 }, (_, i) => ({
  x: ((i * 37.3 + 11) % 96) / 100 + 0.02,
  y: ((i * 23.7 + 7) % 44) / 100 + 0.03,
  r: 0.7 + (i % 3) * 0.45,
  twinkleOffset: i * 0.9,
}));

export function LivingSumiArtwork({ theme }: LivingSumiArtworkProps) {
  const isMobile = useIsMobile();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rippleCount, setRippleCount] = useState(0);

  const themeRef = useRef(theme);
  const isMobileRef = useRef(isMobile);
  const kickRenderRef = useRef<((durationMs?: number) => void) | null>(null);

  const stateRef = useRef<{
    nightFactor: number;
    ensoPulse: number;
    pointer: { active: boolean; down: boolean; x: number; y: number; vx: number; vy: number };
    smoothPointer: { x: number; y: number };
    koi: KoiFish[];
    ripples: RippleWave[];
    bamboo: BambooStalk[];
    particles: DriftParticle[];
    birds: InkBird[];
    nextId: number;
    lastHoverRippleAt: number;
  }>({
    nightFactor: theme === 'dark' ? 1 : 0,
    ensoPulse: 0,
    pointer: { active: false, down: false, x: 0.5, y: 0.45, vx: 0, vy: 0 },
    smoothPointer: { x: 0.5, y: 0.45 },
    koi: createInitialKoi(),
    ripples: [],
    bamboo: createBambooGrove(),
    particles: createInitialParticles(26),
    birds: createInitialBirds(),
    nextId: 1,
    lastHoverRippleAt: 0,
  });

  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);

  useEffect(() => {
    if (themeRef.current !== theme) {
      themeRef.current = theme;
      stateRef.current.ensoPulse = 1;
      if (isMobileRef.current) {
        stateRef.current.nightFactor = theme === 'dark' ? 1 : 0;
        kickRenderRef.current?.(360);
      }
    }
  }, [theme]);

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
    ) => {
      ctx.save();
      const pillarH = 88 * scale;
      const pillarSpan = 56 * scale;
      const topBarW = 104 * scale;
      const lowerBarW = 84 * scale;

      const bodyColor = isReflection
        ? lerpRgbaColor('#18181D', '#E8E4DC', night, 0.22)
        : lerpHexColor('#18181D', '#101015', night);
      const lacquerColor = isReflection
        ? lerpRgbaColor('#C6281E', '#E53E30', night, 0.34)
        : lerpHexColor('#C6281E', '#E53E30', night);

      if (isReflection) {
        // Horizontal sliced shimmering water reflection affected by active ripples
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

          // Twin reflected pillars
          ctx.fillStyle = bodyColor;
          ctx.fillRect(-pillarSpan * 0.5 + rippleOffset - 3 * scale, sy, 6 * scale, sliceH + 0.6);
          ctx.fillRect(pillarSpan * 0.5 + rippleOffset - 3 * scale, sy, 6 * scale, sliceH + 0.6);

          // Reflected crossbeams at proportional depth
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

      // Subtle night rim glow behind torii pillars
      if (night > 0.15) {
        const glow = ctx.createRadialGradient(0, -pillarH * 0.6, 6, 0, -pillarH * 0.5, 95 * scale);
        glow.addColorStop(0, hexWithAlpha('#E53E30', 0.22 * night));
        glow.addColorStop(1, hexWithAlpha('#E53E30', 0));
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

      // Vermilion inner accents on pillars
      ctx.fillStyle = lacquerColor;
      ctx.fillRect(-pillarSpan * 0.46, -pillarH * 0.85, 2.2 * scale, pillarH * 0.78);
      ctx.fillRect(pillarSpan * 0.43, -pillarH * 0.85, 2.2 * scale, pillarH * 0.78);

      // Secondary tie beam (Nuki)
      ctx.fillStyle = lacquerColor;
      ctx.fillRect(-lowerBarW * 0.5, -pillarH * 0.76, lowerBarW, 6.2 * scale);

      // Central plaque (Gakuzuka)
      ctx.fillStyle = bodyColor;
      ctx.fillRect(-5.5 * scale, -pillarH * 0.96, 11 * scale, 17 * scale);
      ctx.fillStyle = lacquerColor;
      ctx.fillRect(-2.5 * scale, -pillarH * 0.91, 5 * scale, 9 * scale);

      // Upturned curved top lintel (Kasagi)
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(-topBarW * 0.54, -pillarH * 1.07);
      ctx.quadraticCurveTo(0, -pillarH * 0.93, topBarW * 0.54, -pillarH * 1.07);
      ctx.lineTo(topBarW * 0.49, -pillarH * 0.95);
      ctx.quadraticCurveTo(0, -pillarH * 0.85, -topBarW * 0.49, -pillarH * 0.95);
      ctx.closePath();
      ctx.fill();

      // Vermilion underside trim of Kasagi
      ctx.strokeStyle = lacquerColor;
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.moveTo(-topBarW * 0.48, -pillarH * 0.95);
      ctx.quadraticCurveTo(0, -pillarH * 0.86, topBarW * 0.48, -pillarH * 0.95);
      ctx.stroke();

      // Stone pedestal bases (Nemaki)
      ctx.fillStyle = lerpHexColor('#111114', '#08080A', night);
      ctx.fillRect(-pillarSpan * 0.56, -8 * scale, 12 * scale, 10 * scale);
      ctx.fillRect(pillarSpan * 0.36, -8 * scale, 12 * scale, 10 * scale);

      ctx.restore();
    };

    const drawWanderer = (x: number, y: number, scale: number, night: number, windForce: number, timeSec: number) => {
      ctx.save();
      ctx.translate(x, y);
      const cloakFlutter = Math.sin(timeSec * 3.1) * 3.5 + windForce * 18;

      // Dark stone ink shore beneath wanderer
      ctx.fillStyle = lerpHexColor('#1A191D', '#0A0A0E', night);
      ctx.beginPath();
      ctx.moveTo(-46 * scale, 6 * scale);
      ctx.quadraticCurveTo(-10 * scale, -6 * scale, 32 * scale, 2 * scale);
      ctx.lineTo(44 * scale, 9 * scale);
      ctx.lineTo(-48 * scale, 9 * scale);
      ctx.closePath();
      ctx.fill();

      // Flowing ink cloak silhouette
      ctx.fillStyle = lerpHexColor('#141418', '#070709', night);
      ctx.beginPath();
      ctx.moveTo(-4 * scale, -24 * scale);
      ctx.quadraticCurveTo(5 * scale, -22 * scale, 8 * scale, -10 * scale);
      ctx.quadraticCurveTo(10 * scale + cloakFlutter * 0.7, -3 * scale, 12 * scale + cloakFlutter, 2 * scale);
      ctx.lineTo(-10 * scale + cloakFlutter * 0.25, 2 * scale);
      ctx.quadraticCurveTo(-11 * scale, -12 * scale, -4 * scale, -24 * scale);
      ctx.closePath();
      ctx.fill();

      // Subtle crimson sash / katana hilt glinting
      ctx.strokeStyle = lerpHexColor('#C6281E', '#E53E30', night);
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.moveTo(-12 * scale, -11 * scale);
      ctx.lineTo(9 * scale, -16 * scale);
      ctx.stroke();

      // Conical kasa straw hat
      ctx.fillStyle = lerpHexColor('#111114', '#16161D', night);
      ctx.beginPath();
      ctx.moveTo(-14 * scale, -24 * scale);
      ctx.lineTo(0, -32 * scale);
      ctx.lineTo(14 * scale, -24 * scale);
      ctx.quadraticCurveTo(0, -21.5 * scale, -14 * scale, -24 * scale);
      ctx.closePath();
      ctx.fill();

      // Rim highlight on hat in night mode
      if (night > 0.2) {
        ctx.strokeStyle = hexWithAlpha('#E53E30', 0.55 * night);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-13 * scale, -24 * scale);
        ctx.lineTo(0, -32 * scale);
        ctx.lineTo(13 * scale, -24 * scale);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawKoi = (koi: KoiFish, night: number) => {
      const segs = koi.segments;
      if (segs.length < 3) return;

      ctx.save();
      const baseAlpha = koi.variant === 'vermilion' ? 0.85 : lerp(0.7, 0.58, night);
      const bodyFill =
        koi.variant === 'vermilion'
          ? lerpRgbaColor('#C6281E', '#E53E30', night, baseAlpha)
          : lerpRgbaColor('#1D1D22', '#C9C4BA', night, baseAlpha);
      const finFill =
        koi.variant === 'vermilion'
          ? lerpRgbaColor('#E45749', '#F07569', night, 0.45)
          : lerpRgbaColor('#3A3A42', '#A8A39A', night, 0.35);

      // Pectoral fins at segment 2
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

      // Articulated tapered body segments
      for (let i = segs.length - 1; i >= 0; i--) {
        const s = segs[i];
        const t = i / (segs.length - 1);
        const radius = (Math.sin((1 - t * 0.85) * Math.PI) * 4.4 + 1.1) * koi.size;
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flowing translucent brush tail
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

    const drawBamboo = (stalk: BambooStalk, night: number) => {
      const startX = stalk.baseX * width;
      const startY = height * 1.03;
      const totalH = stalk.height * height;
      const tipShift = stalk.bend * width * 0.95;

      const stemColor = lerpRgbaColor('#1C1D1B', '#2C2E34', night, 0.84);
      const leafColor = lerpRgbaColor('#1B1D1A', '#343740', night, 0.78);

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

        // Bamboo joint ring
        ctx.strokeStyle = lerpRgbaColor('#0E0E10', '#4A4E59', night, 0.65);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(currX - segW * 0.85, currY);
        ctx.lineTo(currX + segW * 0.85, currY);
        ctx.stroke();

        // Clustered calligraphic bamboo leaves on upper nodes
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

    const drawEnso = (cx: number, cy: number, radius: number, night: number, timeSec: number, pulse: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(timeSec * 0.32) * 0.08 - 0.55);

      const ensoRadius = radius + pulse * 16;
      const steps = 24;
      const arcSpan = Math.PI * 1.82;

      for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const a0 = t0 * arcSpan;
        const a1 = t1 * arcSpan;
        const bristle = Math.sin(t0 * Math.PI) * (5.2 + pulse * 2.5) + 0.8;
        const dryFade = t0 > 0.72 ? (1 - t0) / 0.28 : 1;

        ctx.strokeStyle = lerpRgbaColor(
          '#18181D',
          '#F2ECE1',
          night,
          (0.24 + pulse * 0.25) * dryFade,
        );
        ctx.lineWidth = bristle;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, ensoRadius, a0, a1);
        ctx.stroke();
      }
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      const mobile = isMobileRef.current;

      // On mobile, pace interactive bursts to ~24fps so touch interactions stay smooth without overheating phones
      if (mobile && lastDrawTs > 0 && now - lastDrawTs < 40 && now < burstUntil) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = clamp((now - lastTs) / 1000, 0.001, 0.05);
      lastTs = now;
      lastDrawTs = now;

      if (!isVisible) {
        if (!prefersReducedMotion && !mobile) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
        return;
      }
      const timeSec = now * 0.001;
      const st = stateRef.current;

      // Instant spring-smooth Day <-> Night morph (0ms network delay!)
      const targetNight = themeRef.current === 'dark' ? 1 : 0;
      st.nightFactor = lerp(st.nightFactor, targetNight, 1 - Math.exp(-dt * 9.5));
      if (Math.abs(st.nightFactor - targetNight) < 0.002) st.nightFactor = targetNight;

      // Decay enso pulse
      st.ensoPulse = Math.max(0, st.ensoPulse - dt * 1.45);

      // Smooth pointer parallax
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

      // 1. Sky / Washi Paper <-> Obsidian Night Canvas
      const skyGrad = ctx.createLinearGradient(0, 0, 0, waterY);
      skyGrad.addColorStop(0, lerpHexColor('#F6F2E8', '#07070A', night));
      skyGrad.addColorStop(0.58, lerpHexColor('#EFE9DB', '#101016', night));
      skyGrad.addColorStop(1, lerpHexColor('#E6DDCC', '#1B1418', night));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle night constellations
      if (night > 0.08) {
        for (const star of NIGHT_STARS) {
          const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 2.1 + star.twinkleOffset);
          ctx.fillStyle = hexWithAlpha('#F2EFE9', night * twinkle * 0.55);
          ctx.beginPath();
          ctx.arc(star.x * width - pxOffset * 0.15, star.y * height - pyOffset * 0.12, star.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Celestial Sun (Washi Day) <-> Glowing Crimson Blood Moon (Sumi Night)
      const sunX = width * 0.62 - pxOffset * 0.35;
      const sunY = height * 0.23 - pyOffset * 0.3;
      const sunRadius = Math.min(width, height) * 0.085;

      // Atmospheric halo
      const haloGrad = ctx.createRadialGradient(sunX, sunY, sunRadius * 0.4, sunX, sunY, sunRadius * (2.6 + night * 1.4));
      haloGrad.addColorStop(0, lerpRgbaColor('#C6281E', '#E53E30', night, 0.18 + night * 0.32 + st.ensoPulse * 0.16));
      haloGrad.addColorStop(0.55, lerpRgbaColor('#C6281E', '#E53E30', night, 0.05 + night * 0.12));
      haloGrad.addColorStop(1, 'rgba(198, 40, 30, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius * (2.6 + night * 1.4), 0, Math.PI * 2);
      ctx.fill();

      // Breathing Enso brush circle around sun/moon
      drawEnso(sunX, sunY, sunRadius * 1.52, night, timeSec, st.ensoPulse);

      // Sun / Moon disc
      const discGrad = ctx.createRadialGradient(
        sunX - sunRadius * 0.2,
        sunY - sunRadius * 0.2,
        sunRadius * 0.1,
        sunX,
        sunY,
        sunRadius,
      );
      discGrad.addColorStop(0, lerpHexColor('#DC3A2E', '#FF6859', night));
      discGrad.addColorStop(1, lerpHexColor('#B42017', '#C9251B', night));
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
      ctx.fill();

      // 3. Drifting Ink Birds (visible mostly in Day/twilight)
      if (!prefersReducedMotion) {
        for (const bird of st.birds) {
          bird.x += bird.speed * dt;
          bird.flapPhase += dt * 5.2;
          if (bird.x > 1.12) bird.x = -0.1;
        }
      }
      const birdAlpha = lerp(0.58, 0.22, night);
      ctx.strokeStyle = lerpRgbaColor('#1A1A20', '#D8D2C7', night, birdAlpha);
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
        lerpRgbaColor('#5B5A5F', '#292933', night, 0.44),
        lerpRgbaColor('#D8D1C3', '#15141C', night, 0.14),
        waterY,
      );

      // Floating horizontal mountain mist ribbon 1
      const mistShift = Math.sin(timeSec * 0.35) * 24;
      const mistGrad1 = ctx.createLinearGradient(0, waterY * 0.65, 0, waterY);
      mistGrad1.addColorStop(0, lerpRgbaColor('#F6F2E8', '#14131A', night, 0));
      mistGrad1.addColorStop(0.5, lerpRgbaColor('#F6F2E8', '#1F1B24', night, 0.42));
      mistGrad1.addColorStop(1, lerpRgbaColor('#F6F2E8', '#14131A', night, 0));
      ctx.fillStyle = mistGrad1;
      ctx.fillRect(mistShift - 30, waterY * 0.62, width + 60, waterY * 0.36);

      drawMountainLayer(
        MID_MOUNTAIN,
        -pxOffset * 0.72,
        -pyOffset * 0.45,
        lerpRgbaColor('#2B2A2E', '#181821', night, 0.78),
        lerpRgbaColor('#8A8479', '#0D0C12', night, 0.32),
        waterY,
      );

      drawMountainLayer(
        NEAR_MOUNTAIN,
        -pxOffset * 1.05,
        -pyOffset * 0.55,
        lerpRgbaColor('#18181D', '#0C0C11', night, 0.9),
        lerpRgbaColor('#28262B', '#08080B', night, 0.76),
        waterY,
      );

      // 5. Mirror Lake Surface
      const waterGrad = ctx.createLinearGradient(0, waterY, 0, height);
      waterGrad.addColorStop(0, lerpHexColor('#DDD5C5', '#0E0D13', night));
      waterGrad.addColorStop(0.42, lerpHexColor('#E8E1D3', '#09090D', night));
      waterGrad.addColorStop(1, lerpHexColor('#D4CBBA', '#050507', night));
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterY, width, height - waterY);

      // Sun/Moon shimmering reflection column on water
      for (let i = 0; i < 12; i++) {
        const wy = waterY + 6 + i * ((height - waterY - 12) / 12);
        const shimmerW = Math.max(8, sunRadius * (1.5 - i * 0.1)) + Math.sin(timeSec * 2.5 + i) * 7;
        const shimmerX = sunX + Math.sin(timeSec * 1.9 + i * 0.8) * 5;
        ctx.fillStyle = lerpRgbaColor('#C6281E', '#E53E30', night, (0.22 + night * 0.24) * (1 - i / 13));
        ctx.fillRect(shimmerX - shimmerW * 0.5, wy, shimmerW, 2.2);
      }

      // Horizon hairline
      ctx.strokeStyle = lerpRgbaColor('#1A1A1E', '#E53E30', night, 0.2);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.lineTo(width, waterY);
      ctx.stroke();

      // 6. Update & Draw Articulated Swimming Koi Fish (beneath reflections)
      if (!prefersReducedMotion) {
        st.koi = st.koi.map((fish) => stepKoiFish(fish, dt, st.pointer, WATER_LINE_Y, false));
      }
      for (const fish of st.koi) {
        drawKoi(fish, night);
      }

      // 7. Torii Gate Reflection + Standing Torii Gate + Lone Wanderer
      const toriiScale = clamp(width / 430, 0.72, 1.15);
      const toriiX = width * 0.58 - pxOffset * 0.52;
      const toriiBaseY = waterY + 4;

      if (!prefersReducedMotion) {
        st.ripples = stepRipples(st.ripples, dt);
      }

      drawTorii(toriiX, toriiBaseY + 2, toriiScale, night, true, timeSec, st.ripples);
      drawTorii(toriiX, toriiBaseY, toriiScale, night, false, timeSec, st.ripples);

      drawWanderer(
        width * 0.27 - pxOffset * 0.75,
        waterY + 12,
        toriiScale * 0.92,
        night,
        st.pointer.vx,
        timeSec,
      );

      // 8. Concentric Zen Water Ripples
      for (const wave of st.ripples) {
        const rx = wave.radius * width;
        const ry = rx * 0.28;
        ctx.strokeStyle = wave.accent
          ? lerpRgbaColor('#C6281E', '#E53E30', night, wave.alpha * 0.8)
          : lerpRgbaColor('#18181D', '#E8E3D9', night, wave.alpha * 0.58);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(wave.x * width, wave.y * height, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Inner harmonic ring
        if (rx > 14) {
          ctx.strokeStyle = lerpRgbaColor('#18181D', '#E53E30', night, wave.alpha * 0.3);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(wave.x * width, wave.y * height, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 9. Foreground Swaying Bamboo Grove (bends gently from cursor)
      if (!prefersReducedMotion) {
        st.bamboo = st.bamboo.map((stalk) =>
          computeBambooBend(stalk, timeSec, dt, st.pointer, 1.0),
        );
      }
      for (const stalk of st.bamboo) {
        drawBamboo(stalk, night);
      }

      // 10. Drifting Crimson Maple Petals (Day) / Glowing Red Embers (Night)
      for (const p of st.particles) {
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

          // In Night mode, embers rise gently upward; in Day mode, petals drift downward
          const verticalDrift = lerp(p.vy, -Math.abs(p.vy) * 1.25, night);
          p.x += (p.vx + swirlX + pushVx) * dt;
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
        ctx.rotate(p.rotation);

        if (night > 0.5) {
          // Glowing crimson lantern ember
          ctx.fillStyle = hexWithAlpha(p.kind === 'ink' ? '#F4A261' : '#E53E30', p.alpha * 0.95);
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Calligraphic maple petal / sumi leaf
          ctx.fillStyle =
            p.kind === 'ink'
              ? hexWithAlpha('#242429', p.alpha * 0.6)
              : hexWithAlpha('#C6281E', p.alpha * 0.85);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.45, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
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
      // Mobile renders a crisp static sumi-e composition immediately (0% idle CPU) and animates only in short touch bursts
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

  // Re-render single frame on theme change if reduced motion is active
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedMotion) return;
    stateRef.current.nightFactor = theme === 'dark' ? 1 : 0;
    kickRenderRef.current?.(0);
  }, [theme]);

  const toNormalized = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0.5, y: 0.5 };
    return {
      x: clamp((clientX - rect.left) / rect.width, 0, 1),
      y: clamp((clientY - rect.top) / rect.height, 0, 1),
    };
  };

  const triggerWaterRipple = (nx: number, ny: number, accent = false, count = 1) => {
    const st = stateRef.current;
    for (let i = 0; i < count; i++) {
      st.ripples.push(
        spawnRipple(
          st.nextId++,
          nx + (i - (count - 1) / 2) * 0.015,
          clamp(ny, WATER_LINE_Y + 0.02, 0.96),
          accent || i === 0,
          0.22 + i * 0.06,
        ),
      );
    }
    if (st.ripples.length > 18) st.ripples.splice(0, st.ripples.length - 18);
    setRippleCount((c) => c + 1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toNormalized(e.clientX, e.clientY);
    const st = stateRef.current;
    st.pointer.active = true;
    st.pointer.down = true;
    st.pointer.x = x;
    st.pointer.y = y;

    // Check if user clicked the Sun / Moon -> fire Enso resonance pulse!
    const distToSun = Math.hypot(x - 0.62, y - 0.23);
    if (distToSun < 0.13) {
      st.ensoPulse = 1.25;
      triggerWaterRipple(0.62, WATER_LINE_Y + 0.12, true, 2);
      if (isMobileRef.current) kickRenderRef.current?.(900);
      return;
    }

    // Ripple-only interactive sanctuary: touch anywhere to ripple the lake and summon koi
    triggerWaterRipple(x, Math.max(y, WATER_LINE_Y + 0.04), true, 3);
    st.koi = st.koi.map((fish) => stepKoiFish(fish, 0.03, st.pointer, WATER_LINE_Y, true));

    if (isMobileRef.current) {
      kickRenderRef.current?.(900);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toNormalized(e.clientX, e.clientY);
    const st = stateRef.current;
    const dx = x - st.pointer.x;
    const dy = y - st.pointer.y;
    st.pointer.vx = clamp(dx * 16, -0.8, 0.8);
    st.pointer.vy = clamp(dy * 16, -0.8, 0.8);
    st.pointer.active = true;
    st.pointer.x = x;
    st.pointer.y = y;

    if (y >= WATER_LINE_Y) {
      const now = performance.now();
      if (now - st.lastHoverRippleAt > 220) {
        st.lastHoverRippleAt = now;
        triggerWaterRipple(x, y, false, 1);
        if (isMobileRef.current) kickRenderRef.current?.(900);
      }
    }
  };

  const handlePointerUp = () => {
    stateRef.current.pointer.down = false;
    if (isMobileRef.current) kickRenderRef.current?.(450);
  };

  const handlePointerLeave = () => {
    stateRef.current.pointer.active = false;
    stateRef.current.pointer.down = false;
  };

  return (
    <div className="relative flex min-h-[290px] overflow-hidden rounded-2xl border border-[var(--line-hairline)] bg-[var(--bg-surface)] sm:min-h-[340px] lg:col-span-5 lg:min-h-[440px]">
      {/* Vertical Japanese/Chinese Exhibition Margin */}
      <div
        aria-hidden="true"
        className="hidden w-11 shrink-0 flex-col items-center justify-between border-r border-[var(--line-hairline)] bg-[var(--bg-elevated)] py-5 sm:flex"
      >
        <span className="vertical-jp font-jp text-xs font-semibold tracking-[0.28em] text-[var(--vermilion)]">
          闇に沈む
        </span>
        <span className="h-8 w-[1px] bg-[var(--line-hairline)]" />
        <span className="vertical-jp font-jp text-[11px] tracking-[0.22em] text-[var(--ink-muted)]">
          墨與代碼
        </span>
      </div>

      {/* Interactive Living Sumi-e Sanctuary Canvas (Ripple Only) */}
      <div ref={containerRef} className="relative flex-1 overflow-hidden select-none">
        <canvas
          ref={canvasRef}
          data-testid="living-sumi-canvas"
          data-theme={theme}
          data-mode="ripple"
          data-mobile={isMobile ? 'true' : 'false'}
          data-ripples={rippleCount}
          aria-label="Interactive Japanese sumi-e living ink artwork with torii gate, mountains, swimming koi, and ripple reflections"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className="absolute inset-0 block h-full w-full cursor-pointer touch-pan-y md:touch-none"
        />

        {/* Subtle Top-Left Poetic Title Tag */}
        <div className="pointer-events-none absolute top-3 left-3.5 flex items-center gap-2 text-[11px] sm:top-3.5 sm:left-4">
          <span className="font-jp font-semibold tracking-widest text-[var(--vermilion)]">
            {theme === 'light' ? '昼 · 墨山孤影' : '夜 · 紅月闇影'}
          </span>
          <span aria-hidden="true" className="text-[var(--ink-muted)]">
            ·
          </span>
          <span className="font-mono text-[var(--ink-muted)]">{PROFILE.domain}</span>
        </div>

        {/* Clean Unobstructed Bottom Whisper Caption */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#08080A]/62 via-[#08080A]/18 to-transparent px-3.5 pt-8 pb-3 sm:px-4 sm:pb-3.5">
          <p className="text-[11px] font-medium tracking-wide text-[#EFECE6]/88">
            Touch the water to ripple reflections · Click sun for Enso
          </p>
        </div>
      </div>
    </div>
  );
}
