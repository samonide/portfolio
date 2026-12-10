import { useEffect, useRef, useState } from 'react';
import { PROFILE } from '../data/samonideData';
import {
  clamp,
  createBambooGrove,
  createInitialBirds,
  createInitialKoi,
  createInitialParticles,
  spawnRipple,
  stepKoiFish,
} from '../utils/sumiArtworkEngine';

import { useIsMobile } from '../utils/useIsMobile';
import { useLivingSumiCanvas, WATER_LINE_Y, type LivingSumiState } from './useLivingSumiCanvas';

interface LivingSumiArtworkProps {
  theme: 'light' | 'dark';
}


export function LivingSumiArtwork({ theme }: LivingSumiArtworkProps) {
  const isMobile = useIsMobile();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rippleCount, setRippleCount] = useState(0);

  const themeRef = useRef(theme);
  const isMobileRef = useRef(isMobile);
  const kickRenderRef = useRef<((durationMs?: number) => void) | null>(null);

  const stateRef = useRef<LivingSumiState>({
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

  useLivingSumiCanvas({ containerRef, canvasRef, stateRef, themeRef, isMobileRef, kickRenderRef, isMobile });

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
