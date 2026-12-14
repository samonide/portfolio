import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { lanternMask } from '../utils/darknessEgg';

interface DarknessLanternProps {
  onExit: () => void;
}

/**
 * 闇に沈む easter egg: the whole page sinks into darkness and only a warm
 * paper lantern following the pointer lights the way. The veil ignores
 * pointer events so the site stays fully usable underneath.
 */
export function DarknessLantern({ onExit }: DarknessLanternProps) {
  const veilRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const veil = veilRef.current;
    if (!veil) return;

    const radius = () => (window.innerWidth < 768 ? 115 : 165);
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let frame: number | null = null;

    const paint = () => {
      frame = null;
      veil.style.background = lanternMask(x, y, radius());
    };
    const schedule = (nx: number, ny: number) => {
      x = nx;
      y = ny;
      if (frame === null) frame = window.requestAnimationFrame(paint);
    };

    const onPointer = (e: PointerEvent) => schedule(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) schedule(touch.clientX, touch.clientY);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit();
    };

    paint();
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('resize', paint);
    window.addEventListener('keydown', onKey);
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('resize', paint);
      window.removeEventListener('keydown', onKey);
    };
  }, [onExit]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none fixed inset-0 z-[60]"
    >
      {/* Hidden note, only readable when the lantern sweeps across it */}
      <div
        aria-hidden="true"
        className="absolute bottom-[18%] left-[8%] max-w-[260px] rounded-lg border border-[#C9A36A]/40 bg-[#120E09]/90 px-4 py-3 text-[#F3E3C3] shadow-2xl"
      >
        <p className="font-jp text-lg font-semibold text-[#E8B26A]">灯 · 蛍</p>
        <p className="mt-1 text-xs leading-relaxed">
          You found the light. Even in the dark, the cyber janitor keeps sweeping.
        </p>
      </div>

      <div ref={veilRef} aria-hidden="true" className="absolute inset-0" />

      <div
        role="status"
        className="pointer-events-auto absolute top-4 left-1/2 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-lg border border-[#C9A36A]/35 bg-[#0B0907]/90 px-4 py-2.5 text-xs text-[#EADCC2] shadow-xl backdrop-blur-md"
      >
        <p>
          <span className="font-jp font-semibold text-[#E8B26A]">闇に沈む</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          You sank into the darkness. Find what the lantern hides.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[36px] shrink-0 cursor-pointer rounded-md border border-[#C9A36A]/45 px-2.5 py-1 font-medium text-[#F3E3C3] transition-colors hover:border-[#E8B26A] hover:text-[#E8B26A]"
        >
          <span className="font-jp">浮上</span> Surface
          <kbd className="ml-1.5 hidden font-mono text-[10px] text-[#B9A788] sm:inline">Esc</kbd>
        </button>
      </div>
    </motion.div>
  );
}
