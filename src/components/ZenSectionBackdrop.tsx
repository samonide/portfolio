import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

interface ZenSectionBackdropProps {
  kanji: string;
  align?: 'right' | 'left';
}

/**
 * Lightweight GPU-composited scroll-parallax Kanji ink watermark.
 * Drifts gently in depth as visitors scroll through each chapter.
 */
export function ZenSectionBackdrop({ kanji, align = 'right' }: ZenSectionBackdropProps) {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: anchorRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-28, 36]);

  return (
    <div
      ref={anchorRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <motion.span
        style={{ y }}
        className={`font-jp absolute top-4 text-[7.5rem] leading-none font-bold text-[var(--ink-primary)] opacity-[0.042] will-change-transform dark:opacity-[0.055] sm:top-6 sm:text-[10.5rem] ${
          align === 'right' ? 'right-3 sm:right-8' : 'left-3 sm:left-8'
        }`}
      >
        {kanji}
      </motion.span>
    </div>
  );
}

interface ZenBrushRuleProps {
  className?: string;
}

/**
 * Ink-brush horizontal divider that draws from left to right when scrolled into view.
 */
export function ZenBrushRule({ className = '' }: ZenBrushRuleProps) {
  return (
    <div className={`relative flex items-center ${className}`} aria-hidden="true">
      <motion.span
        initial={{ scale: 0, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
      />
      <motion.div
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: 'left' }}
        className="ml-2 h-[1px] flex-1 bg-gradient-to-r from-[var(--accent)]/45 via-[var(--line-hairline)] to-transparent will-change-transform"
      />
    </div>
  );
}
