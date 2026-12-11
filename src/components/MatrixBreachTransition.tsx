import { useEffect, useRef } from 'react';

interface MatrixBreachTransitionProps {
  entering: boolean;
  onSwapTheme: () => void;
  onComplete: () => void;
}

const GLYPHS = '01011001ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ01';

/**
 * Full-screen cinematic Matrix digital-rain & chromatic glitch breach transition.
 * Calls onSwapTheme() at peak visual density (~520ms) so the entire site transforms
 * beneath the cascading phosphor curtain, then dissolves out cleanly.
 */
export function MatrixBreachTransition({
  entering,
  onSwapTheme,
  onComplete,
}: MatrixBreachTransitionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onSwapRef = useRef(onSwapTheme);
  const onCompleteRef = useRef(onComplete);
  onSwapRef.current = onSwapTheme;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      onSwapRef.current();
      onCompleteRef.current();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      onSwapRef.current();
      onCompleteRef.current();
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onSwapRef.current();
      onCompleteRef.current();
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const fontSize = 18;
    const colCount = Math.ceil(width / fontSize);
    const cols = Array.from({ length: colCount }, (_, i) => ({
      y: -((i * 37) % Math.max(1, Math.floor(height / fontSize))) * fontSize - 40,
      speed: 24 + ((i * 19) % 28),
      trail: 10 + ((i * 7) % 14),
      seed: i * 13 + 7,
    }));

    const durationMs = 1480;
    const swapAtMs = 520;
    let swapped = false;
    let rafId = 0;
    const startTs = performance.now();

    const frame = (now: number) => {
      const elapsed = now - startTs;
      const progress = Math.min(1, elapsed / durationMs);

      if (!swapped && elapsed >= swapAtMs) {
        swapped = true;
        onSwapRef.current();
      }

      // Compute envelope opacity: fast surge -> full curtain hold -> clean dissolve
      let veilAlpha = 1;
      if (progress < 0.22) {
        veilAlpha = progress / 0.22;
      } else if (progress > 0.64) {
        veilAlpha = Math.max(0, 1 - (progress - 0.64) / 0.36);
      }

      ctx.clearRect(0, 0, width, height);

      // Deep pitch-black backdrop curtain
      ctx.fillStyle = `rgba(1, 5, 2, ${(veilAlpha * 0.94).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);

      // Horizontal glitch tear bars during initial breach & peak
      if (progress < 0.52) {
        const tearIntensity = 1 - progress / 0.52;
        const barCount = 9;
        for (let b = 0; b < barCount; b++) {
          const by = ((b * 137 + Math.floor(elapsed * 0.7)) % height);
          const bh = 3 + ((b * 11) % 22);
          ctx.fillStyle =
            b % 3 === 0
              ? `rgba(0, 255, 65, ${(0.28 * tearIntensity).toFixed(3)})`
              : `rgba(180, 255, 198, ${(0.18 * tearIntensity).toFixed(3)})`;
          ctx.fillRect(0, by, width, bh);
        }
      }

      // Cascading Matrix digital rain columns
      ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      for (let i = 0; i < cols.length; i++) {
        const col = cols[i];
        col.y += col.speed * (progress > 0.64 ? 1.35 : 1);
        const x = i * fontSize + fontSize * 0.5;

        for (let t = 0; t < col.trail; t++) {
          const gy = col.y - t * fontSize;
          if (gy < -fontSize || gy > height + fontSize) continue;
          const charIdx = (col.seed + Math.floor(elapsed / 42) + t * 5) % GLYPHS.length;
          const glyph = GLYPHS[charIdx];
          const fade = Math.max(0, 1 - t / col.trail) * veilAlpha;

          if (t === 0) {
            ctx.fillStyle = `rgba(232, 255, 236, ${Math.min(1, fade * 1.15).toFixed(3)})`;
          } else if (t < 3) {
            ctx.fillStyle = `rgba(0, 255, 65, ${(fade * 0.95).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(0, 175, 42, ${(fade * 0.72).toFixed(3)})`;
          }
          ctx.fillText(glyph, x, gy);
        }

        if (col.y - col.trail * fontSize > height) {
          col.y = -fontSize * 2;
        }
      }

      // Expanding radial phosphor shockwave at the swap moment
      if (elapsed >= swapAtMs - 90 && elapsed <= swapAtMs + 420) {
        const waveT = (elapsed - (swapAtMs - 90)) / 510;
        const maxR = Math.hypot(width, height) * 0.62;
        const r = Math.max(8, waveT * maxR);
        ctx.strokeStyle = `rgba(0, 255, 65, ${((1 - waveT) * 0.85).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, (1 - waveT) * 14);
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, r, 0, Math.PI * 2);
        ctx.stroke();

        // Brief phosphor flash right on theme swap
        if (Math.abs(elapsed - swapAtMs) < 95) {
          const flash = 1 - Math.abs(elapsed - swapAtMs) / 95;
          ctx.fillStyle = `rgba(0, 255, 65, ${(flash * 0.24).toFixed(3)})`;
          ctx.fillRect(0, 0, width, height);
        }
      }

      // Center terminal override readout
      if (progress > 0.16 && progress < 0.76) {
        const textAlpha =
          progress < 0.28
            ? (progress - 0.16) / 0.12
            : progress > 0.62
              ? (0.76 - progress) / 0.14
              : 1;
        const label = entering
          ? 'SYSTEM OVERRIDE // MATRIX KERNEL ACTIVE'
          : 'SANCTUARY RESTORED // MATRIX OFFLINE';

        ctx.save();
        ctx.font = '700 14px "JetBrains Mono", monospace';
        const padX = 24;
        const textW = ctx.measureText(label).width;
        const boxW = textW + padX * 2;
        const boxH = 44;
        const bx = (width - boxW) * 0.5;
        const by = (height - boxH) * 0.5;

        ctx.fillStyle = `rgba(2, 10, 3, ${(0.92 * textAlpha).toFixed(3)})`;
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.strokeStyle = `rgba(0, 255, 65, ${(0.9 * textAlpha).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, boxW, boxH);

        ctx.fillStyle = `rgba(210, 255, 220, ${textAlpha.toFixed(3)})`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, width * 0.5, height * 0.5);
        ctx.restore();
      }

      if (elapsed < durationMs) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        onCompleteRef.current();
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [entering]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="matrix-breach-transition"
      className="pointer-events-none fixed inset-0 z-[100] block h-full w-full"
    />
  );
}
