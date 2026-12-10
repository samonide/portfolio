import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { resolveActiveChapter } from '../utils/scrollChapter';

const CHAPTERS = [
  { id: 'top', kanji: '序', label: 'Intro' },
  { id: 'work', kanji: '作', label: 'Work' },
  { id: 'lab', kanji: '技', label: 'Lab' },
  { id: 'craft', kanji: '道', label: 'Craft' },
  { id: 'connect', kanji: '縁', label: 'Connect' },
];

export function ScrollSpine() {
  const [activeId, setActiveId] = useState('top');
  const clickLockUntilRef = useRef(0);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  useEffect(() => {
    let rafId = 0;

    const updateActiveChapter = () => {
      rafId = 0;
      if (performance.now() < clickLockUntilRef.current) return;

      const scrollY = window.scrollY;
      const metrics = CHAPTERS.map((chapter) => {
        const el = document.getElementById(chapter.id);
        if (!el) return null;
        return {
          id: chapter.id,
          top: el.getBoundingClientRect().top + scrollY,
        };
      }).filter((item): item is { id: string; top: number } => item !== null);

      if (metrics.length === 0) return;

      const nextActive = resolveActiveChapter(
        metrics,
        scrollY,
        window.innerHeight,
        document.documentElement.scrollHeight,
      );
      setActiveId((prev) => (prev === nextActive ? prev : nextActive));
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActiveChapter);
      }
    };

    updateActiveChapter();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  const handleChapterClick = (event: MouseEvent<HTMLAnchorElement>, chapterId: string) => {
    event.preventDefault();
    setActiveId(chapterId);
    clickLockUntilRef.current = performance.now() + 650;

    if (chapterId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const target = document.getElementById(chapterId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <aside
      aria-label="Chapter scroll guide"
      className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-center gap-3 xl:flex"
    >
      {/* Silk scroll progress rail */}
      <div className="relative h-24 w-[2px] overflow-hidden rounded-full bg-[var(--line-hairline)]">
        <motion.div
          style={{ scaleY: smoothProgress, transformOrigin: 'top' }}
          className="h-full w-full bg-[var(--vermilion)]"
        />
      </div>

      {/* Interactive kanji chapter nodes */}
      <nav aria-label="Section chapters" className="flex flex-col items-center gap-1.5">
        {CHAPTERS.map((chapter) => {
          const isActive = activeId === chapter.id;
          return (
            <a
              key={chapter.id}
              href={`#${chapter.id}`}
              onClick={(e) => handleChapterClick(e, chapter.id)}
              aria-label={`Jump to ${chapter.label}`}
              aria-current={isActive ? 'location' : undefined}
              className={`group flex h-7 w-7 items-center justify-center rounded-sm font-jp text-xs transition-all duration-150 ${
                isActive
                  ? 'border border-[var(--vermilion)] bg-[var(--vermilion-soft)] font-bold text-[var(--vermilion)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
              title={chapter.label}
            >
              {chapter.kanji}
            </a>
          );
        })}
      </nav>
    </aside>
  );
}
