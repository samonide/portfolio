import { useEffect, useRef } from 'react';

interface SumiCanvasProps {
  theme: 'light' | 'dark';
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
  isVermilion: boolean;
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
  vermilion: boolean;
}

export function SumiCanvas({ theme }: SumiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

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

    const petals: Petal[] = [];
    const brushTrail: BrushPoint[] = [];
    const inkDrops: InkDrop[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      petals.length = 0;
      const count = Math.min(34, Math.max(16, Math.floor((width * height) / 34000)));
      for (let i = 0; i < count; i++) {
        const s = (i + 1) * 48271;
        petals.push({
          x: ((s % 9973) / 9973) * width,
          y: (((s * 3) % 9973) / 9973) * height,
          vx: -0.22 - (i % 4) * 0.11,
          vy: 0.24 + (i % 5) * 0.09,
          size: 4 + (i % 4) * 2.1,
          angle: ((i * 37) % 360) * (Math.PI / 180),
          spin: (i % 2 === 0 ? 1 : -1) * (0.008 + (i % 4) * 0.004),
          alpha: 0.16 + (i % 4) * 0.08,
          isVermilion: i % 3 === 0,
        });
      }
    };

    const drawFrame = () => {
      const isDark = themeRef.current === 'dark';
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural shoji lattice lines
      ctx.strokeStyle = isDark ? 'rgba(244, 241, 234, 0.032)' : 'rgba(18, 17, 15, 0.048)';
      ctx.lineWidth = 1;
      const colStep = 112;
      const rowStep = 84;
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

      // Draw fading calligraphic brush stroke trail
      if (!reducedMotion && brushTrail.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < brushTrail.length; i++) {
          const prev = brushTrail[i - 1];
          const curr = brushTrail[i];
          if (curr.breakBefore) continue;
          const alpha = Math.max(0, curr.life * (isDark ? 0.28 : 0.16));
          if (alpha <= 0.004) continue;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.lineWidth = curr.width * curr.life;
          ctx.strokeStyle = isDark
            ? `rgba(229, 62, 48, ${alpha})`
            : `rgba(18, 17, 15, ${alpha})`;
          ctx.stroke();
        }
        for (let i = brushTrail.length - 1; i >= 0; i--) {
          brushTrail[i].life -= 0.018;
          if (brushTrail[i].life <= 0) brushTrail.splice(i, 1);
        }
      }

      // Draw ink splatter droplets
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
          ctx.fillStyle = d.vermilion
            ? `rgba(198, 40, 30, ${d.life * 0.55})`
            : isDark
              ? `rgba(244, 241, 234, ${d.life * 0.35})`
              : `rgba(18, 17, 15, ${d.life * 0.25})`;
          ctx.fill();
        }
      }

      // Draw drifting vermilion petals & sumi ink motes
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        if (!reducedMotion) {
          p.x += p.vx + Math.sin(p.angle * 1.5) * 0.18;
          p.y += p.vy;
          p.angle += p.spin;
          if (p.x < -20) p.x = width + 20;
          if (p.y > height + 20) {
            p.y = -20;
            p.x = ((p.x + width * 0.37) % width);
          }
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.beginPath();
        // Delicate tapered calligraphy petal shape
        ctx.moveTo(0, -p.size);
        ctx.quadraticCurveTo(p.size * 0.72, 0, 0, p.size);
        ctx.quadraticCurveTo(-p.size * 0.55, 0, 0, -p.size);
        ctx.closePath();

        if (p.isVermilion) {
          ctx.fillStyle = isDark
            ? `rgba(229, 62, 48, ${p.alpha + 0.16})`
            : `rgba(198, 40, 30, ${p.alpha + 0.14})`;
        } else {
          ctx.fillStyle = isDark
            ? `rgba(244, 241, 234, ${p.alpha * 0.7})`
            : `rgba(18, 17, 15, ${p.alpha * 0.65})`;
        }
        ctx.fill();
        ctx.restore();
      }
    };

    let lastTick = 0;
    const tick = (now: number) => {
      rafId = 0;
      if (isMobile) return;
      if (isVisible && now - lastTick >= 32) {
        lastTick = now;
        drawFrame();
      }
      // Stop rescheduling off-screen; the observer restarts on re-entry.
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
        return;
      }
      const dx = lastPointer ? x - lastPointer.x : 0;
      const dy = lastPointer ? y - lastPointer.y : 0;
      const speed = Math.hypot(dx, dy);
      const breakBefore = !lastPointer || speed > 95;
      const brushWidth = Math.max(1.5, Math.min(8.5, 9 - speed * 0.14));

      brushTrail.push({ x, y, life: 1, width: brushWidth, breakBefore });
      if (brushTrail.length > 42) brushTrail.shift();

      if (!breakBefore && speed > 14 && inkDrops.length < 28) {
        inkDrops.push({
          x,
          y,
          vx: (dx * 0.08) + ((brushTrail.length % 3) - 1) * 0.8,
          vy: (dy * 0.08) + (((brushTrail.length + 1) % 3) - 1) * 0.8,
          radius: 1.5 + (speed % 2.4),
          life: 1,
          vermilion: brushTrail.length % 2 === 0,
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

    startOrStopForViewport();
    mobileMq.addEventListener('change', startOrStopForViewport);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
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
      className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
    />
  );
}
