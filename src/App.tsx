import { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowUp, Moon, Sun } from 'lucide-react';
import type { ProjectItem } from './data/samonideData';
import { ConnectSection } from './components/ConnectSection';
import { CraftAndArchiveSection } from './components/CraftAndArchiveSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InteractiveLab, type LabTab } from './components/InteractiveLab';
import { ScrollSpine } from './components/ScrollSpine';
import { WorkSection } from './components/WorkSection';
import { useIsMobile } from './utils/useIsMobile';

const ProjectModal = lazy(() =>
  import('./components/ProjectModal').then((m) => ({ default: m.ProjectModal })),
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette })),
);

const THEME_STORAGE_KEY = 'samonide_theme_mode';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  const isMobile = useIsMobile();
  const [inkWashKey, setInkWashKey] = useState<number>(0);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [labTab, setLabTab] = useState<LabTab>('zenith');
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const shouldShow = window.scrollY > 180;
      setShowScrollTop((prev) => (prev === shouldShow ? prev : shouldShow));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const applyTheme = (next: 'light' | 'dark') => {
    if (next === theme) return;
    setTheme(next);
    if (!isMobile) {
      setInkWashKey((k) => k + 1);
    }
  };

  const toggleTheme = () => {
    applyTheme(theme === 'light' ? 'dark' : 'light');
  };

  const scrollToConnect = () => {
    document.getElementById('connect')?.scrollIntoView({ behavior: isMobile ? 'auto' : 'smooth' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: isMobile ? 'auto' : 'smooth' });
  };

  return (
    <MotionConfig reducedMotion={isMobile ? 'always' : 'user'}>
      <div
        data-theme={theme}
        className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors duration-300"
      >
        {/* Dramatic Ink-Wash Radial Sweep Overlay on Theme Switch (Desktop only) */}
        <AnimatePresence>
          {!isMobile && inkWashKey > 0 && (
            <motion.div
              key={inkWashKey}
              aria-hidden="true"
              initial={{ opacity: 0.32, scale: 0.15 }}
              animate={{ opacity: 0, scale: 2.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              onAnimationComplete={() => setInkWashKey(0)}
              className="pointer-events-none fixed inset-0 z-50 m-auto h-[72vmax] w-[72vmax] rounded-full"
              style={{
                background:
                  theme === 'dark'
                    ? 'radial-gradient(circle, rgba(229,62,48,0.28) 0%, rgba(8,8,10,0.85) 55%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(198,40,30,0.22) 0%, rgba(244,240,232,0.88) 55%, transparent 72%)',
              }}
            />
          )}
        </AnimatePresence>

        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          onContactClick={scrollToConnect}
        />

        <ScrollSpine />

        <main>
          <HeroSection
            theme={theme}
            onOpenCommandPalette={() => setPaletteOpen(true)}
          />
          <WorkSection onSelectProject={setSelectedProject} />
          <InteractiveLab activeTab={labTab} onTabChange={setLabTab} />
          <CraftAndArchiveSection />
          <ConnectSection />
        </main>

        {/* Floating bottom-right action stack: Go to top + Day/Night seal toggle */}
        <div className="fixed right-4 bottom-4 z-30 flex flex-col items-end gap-2 sm:right-5 sm:bottom-5">
          <AnimatePresence>
            {showScrollTop && (
              <motion.button
                type="button"
                data-testid="scroll-to-top-button"
                onClick={scrollToTop}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                aria-label="Scroll back to top"
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] shadow-md transition-colors hover:border-[var(--vermilion)] md:min-h-0 md:bg-[var(--bg-elevated)]/92 md:shadow-lg md:backdrop-blur-md"
              >
                <ArrowUp className="h-3.5 w-3.5 text-[var(--vermilion)]" aria-hidden="true" />
                <span className="font-jp">上</span>
                <span>Top</span>
              </motion.button>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            onClick={toggleTheme}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            aria-label={theme === 'light' ? 'Switch to Sumi Night mode' : 'Switch to Washi Day mode'}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] shadow-md transition-colors hover:border-[var(--vermilion)] md:min-h-0 md:bg-[var(--bg-elevated)]/92 md:shadow-lg md:backdrop-blur-md"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5 text-[var(--vermilion)]" aria-hidden="true" />
                <span className="font-jp">夜</span>
                <span>Sumi</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-[var(--vermilion)]" aria-hidden="true" />
                <span className="font-jp">昼</span>
                <span>Washi</span>
              </>
            )}
          </motion.button>
        </div>

        {selectedProject && (
          <Suspense fallback={null}>
            <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
          </Suspense>
        )}

        {paletteOpen && (
          <Suspense fallback={null}>
            <CommandPalette
              open={paletteOpen}
              theme={theme}
              onToggleTheme={toggleTheme}
              onClose={() => setPaletteOpen(false)}
              onSelectProject={setSelectedProject}
              onJumpLab={setLabTab}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
