import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { PROFILE } from '../data/samonideData';
import {
  clamp,
  createBambooGrove,
  createInitialBirds,
  createInitialKoi,
  createInitialParticles,
  createInitialRain,
  findKoiAtPoint,
  spawnRipple,
  stepKoiFish,
  type KoiSchemeId,
} from '../utils/sumiArtworkEngine';
import { createCyberPackets, createMatrixColumns } from '../utils/matrixSceneEngine';
import { playEnsoBell, playWaterDrop } from '../utils/zenAudio';
import { useIsMobile } from '../utils/useIsMobile';
import { useLivingSumiCanvas, WATER_LINE_Y, type LivingSumiState } from './useLivingSumiCanvas';

interface LivingSumiArtworkProps {
  theme: 'light' | 'dark';
  matrixMode: boolean;
  accentHex: string | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectKoiScheme: (schemeId: KoiSchemeId, origin: { x: number; y: number }) => void;
}

export function LivingSumiArtwork({
  theme,
  matrixMode,
  accentHex,
  soundEnabled,
  onToggleSound,
  onSelectKoiScheme,
}: LivingSumiArtworkProps) {
  const isMobile = useIsMobile();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rippleCount, setRippleCount] = useState(0);
  const [strokeCount, setStrokeCount] = useState(0);

  const themeRef = useRef(theme);
  const matrixModeRef = useRef(matrixMode);
  const accentHexRef = useRef(accentHex);
  const isMobileRef = useRef(isMobile);
  const soundRef = useRef(soundEnabled);
  const kickRenderRef = useRef<((durationMs?: number) => void) | null>(null);

  soundRef.current = soundEnabled;
  matrixModeRef.current = matrixMode;
  accentHexRef.current = accentHex;

  const stateRef = useRef<LivingSumiState>({
    nightFactor: theme === 'dark' || matrixMode ? 1 : 0,
    ensoPulse: 0,
    pointer: { active: false, down: false, x: 0.5, y: 0.45, vx: 0, vy: 0 },
    smoothPointer: { x: 0.5, y: 0.45 },
    koi: createInitialKoi(),
    ripples: [],
    bamboo: createBambooGrove(),
    particles: createInitialParticles(26),
    birds: createInitialBirds(),
    rain: createInitialRain(44, WATER_LINE_Y),
    skyStrokes: [],
    matrixCols: createMatrixColumns(28),
    cyberPackets: createCyberPackets(10),
    activeStrokeId: null,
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
        stateRef.current.nightFactor = theme === 'dark' || matrixModeRef.current ? 1 : 0;
        kickRenderRef.current?.(360);
      }
    }
  }, [theme]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (matrixMode) {
      stateRef.current.ensoPulse = 1.2;
      stateRef.current.nightFactor = 1;
    } else {
      stateRef.current.nightFactor = theme === 'dark' ? 1 : 0;
    }
    if (prefersReducedMotion || isMobileRef.current) {
      kickRenderRef.current?.(isMobileRef.current ? 400 : 0);
    }
  }, [matrixMode, accentHex, theme]);

  useLivingSumiCanvas({
    containerRef,
    canvasRef,
    stateRef,
    themeRef,
    matrixModeRef,
    accentHexRef,
    isMobileRef,
    kickRenderRef,
    isMobile,
  });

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
    if (st.ripples.length > 22) st.ripples.splice(0, st.ripples.length - 22);
    setRippleCount((c) => c + 1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toNormalized(e.clientX, e.clientY);
    const st = stateRef.current;
    st.pointer.active = true;
    st.pointer.down = true;
    st.pointer.x = x;
    st.pointer.y = y;

    // Click Celestial Disc (Sumi) or 3D Cyber Core (Matrix) -> overdrive shockwave
    const coreCenterX = matrixModeRef.current ? 0.5 : 0.62;
    const coreCenterY = matrixModeRef.current ? 0.3 : 0.23;
    const distToCore = Math.hypot(x - coreCenterX, y - coreCenterY);
    if (distToCore < (matrixModeRef.current ? 0.16 : 0.13)) {
      st.ensoPulse = matrixModeRef.current ? 1.45 : 1.25;
      triggerWaterRipple(coreCenterX, WATER_LINE_Y + 0.12, true, matrixModeRef.current ? 3 : 2);
      playEnsoBell(soundRef.current);
      if (isMobileRef.current) kickRenderRef.current?.(900);
      return;
    }

    // Dragging in the sky paints live dissolving sumi calligraphy strokes on desktop;
    // on mobile keep touch scroll effortless and emit a gentle chime/ripple on tap.
    if (y < WATER_LINE_Y) {
      if (isMobileRef.current) {
        triggerWaterRipple(x, WATER_LINE_Y + 0.08, false, 2);
        playWaterDrop(x, soundRef.current);
        kickRenderRef.current?.(820);
        return;
      }
      const strokeId = st.nextId++;
      st.activeStrokeId = strokeId;
      st.skyStrokes.push({
        id: strokeId,
        points: [{ x, y, width: 4.5, life: 1, accent: strokeId % 2 === 0 }],
      });
      if (st.skyStrokes.length > 8) st.skyStrokes.shift();
      setStrokeCount((c) => c + 1);
      playWaterDrop(x, soundRef.current);
      return;
    }

    // Touching the lake ripples reflections (keep koi calm if clicking right on a fish so double-click hits cleanly)
    const clickedKoi = findKoiAtPoint(st.koi, x, y, 0.09);
    triggerWaterRipple(x, Math.max(y, WATER_LINE_Y + 0.04), true, 3);
    playWaterDrop(x, soundRef.current);
    if (!clickedKoi) {
      st.koi = st.koi.map((fish) => stepKoiFish(fish, 0.03, st.pointer, WATER_LINE_Y, true));
    }

    if (isMobileRef.current) {
      kickRenderRef.current?.(900);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (matrixModeRef.current || isMobileRef.current) return;
    const { x, y } = toNormalized(e.clientX, e.clientY);
    if (y < WATER_LINE_Y - 0.02) return;

    const st = stateRef.current;
    const hitKoi = findKoiAtPoint(st.koi, x, y, 0.095);
    if (!hitKoi) return;

    st.ensoPulse = 1.3;
    triggerWaterRipple(hitKoi.x, hitKoi.y, true, 3);
    playEnsoBell(soundRef.current);
    onSelectKoiScheme(hitKoi.schemeId, { x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isMobileRef.current) return;
    const { x, y } = toNormalized(e.clientX, e.clientY);
    const st = stateRef.current;
    const dx = x - st.pointer.x;
    const dy = y - st.pointer.y;
    const speed = Math.hypot(dx, dy);
    st.pointer.vx = clamp(dx * 16, -0.8, 0.8);
    st.pointer.vy = clamp(dy * 16, -0.8, 0.8);
    st.pointer.active = true;
    st.pointer.x = x;
    st.pointer.y = y;

    // Continue sky ink brushstroke while dragging above the lake
    if (st.pointer.down && st.activeStrokeId !== null && y < WATER_LINE_Y + 0.02) {
      const stroke = st.skyStrokes.find((s) => s.id === st.activeStrokeId);
      if (stroke && speed > 0.004) {
        const bristleW = clamp(6.2 - speed * 42, 1.4, 6.2);
        stroke.points.push({
          x,
          y,
          width: bristleW,
          life: 1,
          accent: stroke.id % 2 === 0,
        });
        if (stroke.points.length > 72) stroke.points.shift();
        if (isMobileRef.current) kickRenderRef.current?.(1200);
      }
      return;
    }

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
    stateRef.current.activeStrokeId = null;
    if (isMobileRef.current) kickRenderRef.current?.(450);
  };

  const handlePointerLeave = () => {
    stateRef.current.pointer.active = false;
    stateRef.current.pointer.down = false;
    stateRef.current.activeStrokeId = null;
  };

  const headerTag = matrixMode
    ? '電脳 · 0x00FF41'
    : theme === 'light'
      ? '雨 · 緑青墨雨'
      : '夜雨 · 翡翠雫';

  return (
    <div className="relative flex min-h-[268px] w-full flex-1 overflow-hidden rounded-2xl border border-[var(--line-hairline)] bg-[var(--bg-surface)] sm:min-h-[340px] lg:min-h-[440px]">
      {/* Vertical Japanese/Chinese Exhibition Margin */}
      <div
        aria-hidden="true"
        className="hidden w-11 shrink-0 flex-col items-center justify-between border-r border-[var(--line-hairline)] bg-[var(--bg-elevated)] py-5 sm:flex"
      >
        <span className="vertical-jp font-jp text-xs font-semibold tracking-[0.28em] text-[var(--accent)]">
          {matrixMode ? '電脳空間' : '闇に沈む'}
        </span>
        <span className="h-8 w-[1px] bg-[var(--line-hairline)]" />
        <span className="vertical-jp font-jp text-[11px] tracking-[0.22em] text-[var(--ink-muted)]">
          {matrixMode ? '零壱覚醒' : '緑青墨印'}
        </span>
      </div>

      {/* Interactive Living Sumi-e Sanctuary / Cyberpunk Kernel Core Canvas */}
      <div ref={containerRef} className="relative flex-1 overflow-hidden select-none">
        <canvas
          ref={canvasRef}
          data-testid="living-sumi-canvas"
          data-theme={theme}
          data-matrix={matrixMode ? 'true' : 'false'}
          data-scene={matrixMode ? 'cyberpunk-core' : 'sumi-sanctuary'}
          data-koi-count={stateRef.current.koi.length}
          data-mobile={isMobile ? 'true' : 'false'}
          data-ripples={rippleCount}
          data-strokes={strokeCount}
          aria-label={
            matrixMode
              ? 'Interactive Cyberpunk Matrix 3D core and Neo-Tokyo cyber grid — drag sky to trace circuits, click core or grid to emit EMP pulse'
              : 'Interactive Japanese sumi-e living ink artwork — drag sky to paint dissolving ink, touch lake to ripple reflections, or click sun for Enso chime'
          }
          onPointerDown={handlePointerDown}
          onDoubleClick={handleDoubleClick}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className="absolute inset-0 block h-full w-full cursor-crosshair touch-pan-y md:touch-none"
        />

        {/* Subtle Top-Left Poetic Title Tag + Icon-Only Sound Toggle */}
        <div className="pointer-events-none absolute top-3 right-3 left-3.5 flex items-center justify-between gap-2 text-[11px] sm:top-3.5 sm:right-3.5 sm:left-4">
          <div className="flex items-center gap-2 truncate">
            <span className="font-jp font-semibold tracking-widest text-[var(--accent)]">
              {headerTag}
            </span>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">
              ·
            </span>
            <span className="font-mono text-[var(--ink-muted)]">{PROFILE.domain}</span>
          </div>

          <button
            type="button"
            data-testid="sound-toggle-button"
            onClick={() => {
              onToggleSound();
              if (!soundEnabled) playEnsoBell(true);
            }}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="pointer-events-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[var(--line-hairline)] bg-[var(--bg-elevated)]/92 text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Clean Unobstructed Bottom Scrim (no atmosphere options) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06090B]/74 via-[#06090B]/28 to-transparent px-3.5 pt-10 pb-3 sm:px-4 sm:pb-3.5">
          <p className="text-[11px] font-medium tracking-wide text-[#EEF4F2]/88 sm:hidden">
            Tap lake to ripple · Tap sun to chime
          </p>
          <p className="hidden text-[11px] font-medium tracking-wide text-[#EEF4F2]/88 sm:block">
            {matrixMode
              ? 'Drag sky to trace circuits · Click core or grid to ping'
              : 'Drag sky to paint · Touch lake to ripple'}
          </p>
        </div>
      </div>
    </div>
  );
}
