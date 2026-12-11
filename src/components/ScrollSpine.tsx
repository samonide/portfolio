import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { resolveActiveChapter } from '../utils/scrollChapter';
import { ZEN_CHAPTERS, getZenChapterMeta } from '../utils/mobileZen';

export function ScrollSpine() {
  const [activeId, setActiveId] = useState('top');
  const [showMobileCompass, setShowMobileCompass] = useState(false);
  const [mobileCompassOpen, setMobileCompassOpen] = useState(false);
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
      const scrollY = window.scrollY;
      const shouldShowCompass = scrollY > 120;
      setShowMobileCompass((prev) => (prev === shouldShowCompass ? prev : shouldShowCompass));

      if (performance.now() < clickLockUntilRef.current) return;

      const metrics = ZEN_CHAPTERS.map((chapter) => {
        const el = document.getElementById(chapter.id);
        if (!el) return null;
        return {
          id: chapter.id as string,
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

  // Auto-dismiss mobile chapter tray when the user scrolls
  useEffect(() => {
    if (!mobileCompassOpen) return;
    const onScroll = () => setMobileCompassOpen(false);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [mobileCompassOpen]);

  const jumpToChapter = (chapterId: string) => {
    setActiveId(chapterId);
    setMobileCompassOpen(false);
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

  const handleChapterClick = (event: MouseEvent<HTMLAnchorElement>, chapterId: string) => {
    event.preventDefault();
    jumpToChapter(chapterId);
  };

  const activeChapter = getZenChapterMeta(activeId);

  return (
    <>
      {/* Mobile-only Zen Ink Progress Hairline directly beneath sticky header */}
      <div
        aria-hidden="true"
        data-testid="mobile-zen-progress"
        className="pointer-events-none fixed inset-x-0 top-14 z-30 h-[2px] bg-[var(--line-hairline)]/40 md:hidden"
      >
        <motion.div
          style={{ scaleX: smoothProgress, transformOrigin: 'left' }}
          className="h-full w-full bg-[var(--accent)] will-change-transform"
        />
      </div>

      {/* Mobile-only Floating Zen Chapter Compass — glides in after Hero scroll */}
      <AnimatePresence>
        {showMobileCompass && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-4 left-4 z-30 flex flex-col items-start gap-2 md:hidden"
          >
            <AnimatePresence>
              {mobileCompassOpen && (
                <motion.nav
                  aria-label="Mobile chapter jump"
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col gap-1 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)]/96 p-1.5 shadow-lg backdrop-blur-md"
                >
                  {ZEN_CHAPTERS.map((chapter) => {
                    const isActive = activeId === chapter.id;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        onClick={() => jumpToChapter(chapter.id)}
                        aria-current={isActive ? 'location' : undefined}
                        className={`flex min-h-[38px] min-w-[124px] cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                          isActive
                            ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                            : 'text-[var(--ink-secondary)] active:bg-[var(--bg-surface)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="font-jp text-sm font-semibold">{chapter.kanji}</span>
                          <span>{chapter.label}</span>
                        </span>
                        <span className="font-mono text-[10px] opacity-60">{chapter.index}</span>
                      </button>
                    );
                  })}
                </motion.nav>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              data-testid="mobile-zen-compass"
              data-active-chapter={activeChapter.id}
              onClick={() => setMobileCompassOpen((prev) => !prev)}
              whileTap={{ scale: 0.94 }}
              aria-expanded={mobileCompassOpen}
              aria-label={`Current chapter: ${activeChapter.label}. Tap to jump sections.`}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)]/95 px-3 py-2 text-xs font-medium text-[var(--ink-primary)] shadow-md backdrop-blur-md transition-colors active:border-[var(--accent)]"
            >
              <span className="relative inline-flex h-4 w-4 items-center justify-center overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={activeChapter.kanji}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -10, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="font-jp font-bold text-[var(--accent)]"
                  >
                    {activeChapter.kanji}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span aria-hidden="true" className="h-3 w-[1px] bg-[var(--line-hairline)]" />
              <span className="font-mono text-[11px] tracking-tight text-[var(--ink-secondary)]">
                {activeChapter.index} · {activeChapter.label}
              </span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Right-Rail Scroll Spine */}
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
          {ZEN_CHAPTERS.map((chapter) => {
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
    </>
  );
}
