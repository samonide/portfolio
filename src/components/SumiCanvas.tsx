import { useEffect, useRef } from 'react';
import { hexWithAlpha } from '../utils/sumiArtworkEngine';

interface SumiCanvasProps {
  theme: 'light' | 'dark';
  matrixMode: boolean;
  accentHex: string | null;
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  alpha: number;
  isAccent: boolean;
  bit: '0' | '1';
}

interface BrushPoint {
  x: number;
  y: number;
  life: number;
  width: number;
  breakBefore?: boolean;
}

interface InkDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  accent: boolean;
}

interface BinaryDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  life: number;
  bit: '0' | '1';
  flipCounter: number;
}

export function SumiCanvas({ theme, matrixMode, accentHex }: SumiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  const matrixModeRef = useRef(matrixMode);
  const accentHexRef = useRef(accentHex);
  const redrawRef = useRef<(() => void) | null>(null);

  themeRef.current = theme;
  matrixModeRef.current = matrixMode;
  accentHexRef.current = accentHex;

  useEffect(() => {
    redrawRef.current?.();
  }, [theme, matrixMode, accentHex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobileMq = window.matchMedia('(max-width: 767px)');
    let isMobile = mobileMq.matches;
    let width = 0;
    let height = 0;
    let rafId = 0;
    let isVisible = true;
    let lastPointer: { x: number; y: number } | null = null;
    let lastBinarySpawnAt = 0;
    let binarySeed = 1;
    let totalBinarySpawned = 0;
    let cursor: { x: number; y: number; active: boolean } = { x: 0, y: 0, active: false };

    const petals: Petal[] = [];
    const brushTrail: BrushPoint[] = [];
    const inkDrops: InkDrop[] = [];
    const binaryDrops: BinaryDrop[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      petals.length = 0;
      const count = Math.min(32, Math.max(16, Math.floor((width * height) / 36000)));
      for (let i = 0; i < count; i++) {
        const s = (i + 1) * 48271;
        petals.push({
          x: ((s % 9973) / 9973) * width,
          y: (((s * 3) % 9973) / 9973) * height,
          vx: -0.22 - (i % 4) * 0.1,
          vy: 0.22 + (i % 5) * 0.08,
          size: 3.8 + (i % 4) * 2.0,
          angle: ((i * 37) % 360) * (Math.PI / 180),
          spin: (i % 2 === 0 ? 1 : -1) * (0.008 + (i % 4) * 0.004),
          alpha: 0.14 + (i % 4) * 0.07,
          isAccent: i % 3 === 0,
          bit: i % 2 === 0 ? '1' : '0',
        });
      }
    };

    const drawFrame = () => {
      const isDark = themeRef.current === 'dark';
      const isMatrix = matrixModeRef.current;
      const customAccent = accentHexRef.current;
      const activeAccent = isMatrix
        ? '#00FF41'
        : customAccent ?? (isDark ? '#2DD4B5' : '#0B6E5E');

      ctx.clearRect(0, 0, width, height);

      // Crisp architectural shoji lattice lines (turns emerald matrix grid in cyberpunk mode)
      const colStep = 112;
      const rowStep = 84;
      ctx.strokeStyle = isMatrix
        ? 'rgba(0, 255, 65, 0.055)'
        : isDark
          ? 'rgba(241, 245, 244, 0.03)'
          : 'rgba(17, 21, 22, 0.042)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = colStep; x < width; x += colStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = rowStep; y < height; y += rowStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Pointer-reactive lattice illumination at nearby intersections
      if (!reducedMotion && cursor.active) {
        const radius = 210;
        const startCol = Math.max(colStep, Math.floor((cursor.x - radius) / colStep) * colStep);
        const endCol = Math.min(width, cursor.x + radius);
        const startRow = Math.max(rowStep, Math.floor((cursor.y - radius) / rowStep) * rowStep);
        const endRow = Math.min(height, cursor.y + radius);

        for (let x = startCol; x <= endCol; x += colStep) {
          for (let y = startRow; y <= endRow; y += rowStep) {
            const dist = Math.hypot(x - cursor.x, y - cursor.y);
            if (dist < radius) {
              const strength = 1 - dist / radius;
              const arm = 10 + strength * 12;
              ctx.strokeStyle = hexWithAlpha(
                activeAccent,
                strength * (isMatrix ? 0.52 : isDark ? 0.34 : 0.24),
              );
              ctx.lineWidth = isMatrix ? 1.3 : 1.1;
              ctx.beginPath();
              ctx.moveTo(x - arm, y);
              ctx.lineTo(x + arm, y);
              ctx.moveTo(x, y - arm);
              ctx.lineTo(x, y + arm);
              ctx.stroke();
            }
          }
        }
      }

      if (isMatrix) {
        // Matrix Mode: Falling glowing 0 and 1 binary cursor drops (replaces brush trail)
        if (!reducedMotion && binaryDrops.length > 0) {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (let i = binaryDrops.length - 1; i >= 0; i--) {
            const d = binaryDrops[i];
            d.x += d.vx;
            d.vy += d.gravity;
            d.y += d.vy;
            d.vx *= 0.96;
            d.life -= 0.015;
            d.flipCounter += 1;
            if (d.flipCounter % 11 === 0) {
              d.bit = d.bit === '1' ? '0' : '1';
            }

            if (d.life <= 0 || d.y > height + 24) {
              binaryDrops.splice(i, 1);
              continue;
            }

            ctx.font = `700 ${Math.round(d.size)}px "JetBrains Mono", monospace`;
            // Crisp head flash -> vibrant Matrix green -> deep phosphor fade
            if (d.life > 0.82) {
              ctx.fillStyle = `rgba(224, 255, 232, ${Math.min(1, d.life).toFixed(3)})`;
            } else {
              ctx.fillStyle = `rgba(0, 255, 65, ${(d.life * 0.92).toFixed(3)})`;
            }
            ctx.fillText(d.bit, d.x, d.y);

            // Subtle trailing ghost glyph directly above
            if (d.life > 0.28) {
              ctx.fillStyle = `rgba(0, 175, 42, ${(d.life * 0.36).toFixed(3)})`;
              ctx.fillText(d.bit === '1' ? '0' : '1', d.x, d.y - d.size * 0.95);
            }
          }
          ctx.restore();
        }
      } else {
        // Normal Sanctuary Mode: Fading calligraphic brush stroke trail
        if (!reducedMotion && brushTrail.length > 1) {
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let i = 1; i < brushTrail.length; i++) {
            const prev = brushTrail[i - 1];
            const curr = brushTrail[i];
            if (curr.breakBefore) continue;
            const alpha = Math.max(0, curr.life * (isDark ? 0.26 : 0.14));
            if (alpha <= 0.004) continue;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(curr.x, curr.y);
            ctx.lineWidth = curr.width * curr.life;
            ctx.strokeStyle = isDark
              ? hexWithAlpha(activeAccent, alpha)
              : `rgba(17, 21, 22, ${alpha})`;
            ctx.stroke();
          }
          for (let i = brushTrail.length - 1; i >= 0; i--) {
            brushTrail[i].life -= 0.018;
            if (brushTrail[i].life <= 0) brushTrail.splice(i, 1);
          }
        }

        // Ink splatter droplets
        if (!reducedMotion) {
          for (let i = inkDrops.length - 1; i >= 0; i--) {
            const d = inkDrops[i];
            d.x += d.vx;
            d.y += d.vy;
            d.vx *= 0.96;
            d.vy *= 0.96;
            d.life -= 0.022;
            if (d.life <= 0) {
              inkDrops.splice(i, 1);
              continue;
            }
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.radius * d.life, 0, Math.PI * 2);
            ctx.fillStyle = d.accent
              ? hexWithAlpha(activeAccent, d.life * (isDark ? 0.55 : 0.5))
              : isDark
                ? `rgba(241, 245, 244, ${d.life * 0.32})`
                : `rgba(17, 21, 22, ${d.life * 0.22})`;
            ctx.fill();
          }
        }
      }

      // Drifting Rokusho petals & sumi motes (transform into slow falling ambient 0/1 glyphs in Matrix mode)
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        if (!reducedMotion) {
          let pushX = 0;
          let pushY = 0;
          if (cursor.active) {
            const dx = p.x - cursor.x;
            const dy = p.y - cursor.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 130 && dist > 1) {
              const force = (1 - dist / 130) * 1.45;
              pushX = (dx / dist) * force;
              pushY = (dy / dist) * force;
            }
          }
          p.x += (isMatrix ? 0 : p.vx + Math.sin(p.angle * 1.5) * 0.18) + pushX;
          p.y += (isMatrix ? Math.abs(p.vy) * 3.1 : p.vy) + pushY;
          p.angle += p.spin;
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
          if (p.y > height + 20) {
            p.y = -20;
            p.x = (p.x + width * 0.37) % width;
          }
          if (p.y < -25) p.y = height + 15;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        if (isMatrix) {
          ctx.font = `600 ${Math.round(10 + p.size * 0.9)}px "JetBrains Mono", monospace`;
          ctx.fillStyle = `rgba(0, 255, 65, ${(p.alpha + 0.16).toFixed(3)})`;
          ctx.fillText(p.bit, 0, 0);
        } else {
          ctx.rotate(p.angle);
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.quadraticCurveTo(p.size * 0.72, 0, 0, p.size);
          ctx.quadraticCurveTo(-p.size * 0.55, 0, 0, -p.size);
          ctx.closePath();

          if (p.isAccent) {
            ctx.fillStyle = hexWithAlpha(activeAccent, p.alpha + (isDark ? 0.14 : 0.12));
          } else {
            ctx.fillStyle = isDark
              ? `rgba(241, 245, 244, ${p.alpha * 0.65})`
              : `rgba(17, 21, 22, ${p.alpha * 0.55})`;
          }
          ctx.fill();
        }
        ctx.restore();
      }
    };

    let lastTick = 0;
    const tick = (now: number) => {
      rafId = 0;
      if (isMobile) return;
      if (isVisible && !document.hidden && now - lastTick >= 32) {
        lastTick = now;
        drawFrame();
      }
      if (isVisible && !reducedMotion && !isMobile) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion || isMobile) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        lastPointer = null;
        cursor.active = false;
        return;
      }
      cursor = { x, y, active: true };
      const dx = lastPointer ? x - lastPointer.x : 0;
      const dy = lastPointer ? y - lastPointer.y : 0;
      const speed = Math.hypot(dx, dy);

      if (matrixModeRef.current) {
        const now = performance.now();
        if (now - lastBinarySpawnAt >= 26) {
          lastBinarySpawnAt = now;
          const burst = speed > 22 ? 2 : 1;
          for (let b = 0; b < burst; b++) {
            binarySeed = (binarySeed * 1664525 + 1013904223) >>> 0;
            const jitterX = ((binarySeed % 19) - 9) * 1.1;
            binaryDrops.push({
              x: x + jitterX,
              y: y + b * 6,
              vx: dx * 0.04 + (((binarySeed >> 4) % 9) - 4) * 0.09,
              vy: 0.9 + ((binarySeed >> 8) % 14) * 0.14,
              gravity: 0.095 + ((binarySeed >> 12) % 6) * 0.015,
              size: 13 + ((binarySeed >> 16) % 7),
              life: 1,
              bit: (binarySeed & 1) === 0 ? '0' : '1',
              flipCounter: (binarySeed >> 20) % 9,
            });
            totalBinarySpawned += 1;
          }
          if (binaryDrops.length > 96) {
            binaryDrops.splice(0, binaryDrops.length - 96);
          }
          canvas.dataset.binarySpawned = String(totalBinarySpawned);
        }
        lastPointer = { x, y };
        return;
      }

      const breakBefore = !lastPointer || speed > 95;
      const brushWidth = Math.max(1.5, Math.min(8.5, 9 - speed * 0.14));

      brushTrail.push({ x, y, life: 1, width: brushWidth, breakBefore });
      if (brushTrail.length > 42) brushTrail.shift();

      if (!breakBefore && speed > 14 && inkDrops.length < 28) {
        inkDrops.push({
          x,
          y,
          vx: dx * 0.08 + ((brushTrail.length % 3) - 1) * 0.8,
          vy: dy * 0.08 + (((brushTrail.length + 1) % 3) - 1) * 0.8,
          radius: 1.5 + (speed % 2.4),
          life: 1,
          accent: brushTrail.length % 2 === 0,
        });
      }
      lastPointer = { x, y };
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible && !rafId && !reducedMotion && !isMobile) {
          rafId = window.requestAnimationFrame(tick);
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(canvas);

    const startOrStopForViewport = () => {
      isMobile = mobileMq.matches;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      if (!isMobile) {
        resize();
        drawFrame();
        if (!reducedMotion) {
          rafId = window.requestAnimationFrame(tick);
        }
      }
    };

    redrawRef.current = () => {
      if (!isMobile) drawFrame();
    };

    startOrStopForViewport();
    mobileMq.addEventListener('change', startOrStopForViewport);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      redrawRef.current = null;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      mobileMq.removeEventListener('change', startOrStopForViewport);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="sumi-canvas"
      data-matrix={matrixMode ? 'true' : 'false'}
      className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
    />
  );
}
