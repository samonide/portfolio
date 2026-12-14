import { Suspense, lazy, useCallback, useEffect, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowUp, Moon, Sun } from 'lucide-react';
import { ZENITH_VARIANTS, type ProjectItem, type ZenithVariant } from './data/samonideData';
import { hexWithAlpha, type KoiSchemeId } from './utils/sumiArtworkEngine';
import { computeAccentInk, toggleZenithSiteScheme } from './utils/portfolioLogic';
import { shouldApplySiteAccentOnVariantSelect } from './utils/mobileZen';
import { playEnsoBell, playMatrixBreach } from './utils/zenAudio';
import { CommandPalette } from './components/CommandPalette';
import { ConnectSection } from './components/ConnectSection';
import { CraftAndArchiveSection } from './components/CraftAndArchiveSection';
import { DarknessLantern } from './components/DarknessLantern';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InteractiveLab, type LabTab } from './components/InteractiveLab';
import { MatrixBreachTransition } from './components/MatrixBreachTransition';
import { ScrollSpine } from './components/ScrollSpine';
import { WorkSection } from './components/WorkSection';
import { useIsMobile } from './utils/useIsMobile';

const ProjectModal = lazy(() =>
  import('./components/ProjectModal').then((m) => ({ default: m.ProjectModal })),
);

const THEME_STORAGE_KEY = 'samonide_theme_mode';

type ViewTransitionDoc = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void> };
};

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
  const [paletteInitialQuery, setPaletteInitialQuery] = useState('');
  const [labTab, setLabTab] = useState<LabTab>('zenith');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedZenithVariant, setSelectedZenithVariant] = useState<ZenithVariant>(
    ZENITH_VARIANTS[0],
  );
  const [liveSiteAccentHex, setLiveSiteAccentHex] = useState<string | null>(null);
  const [activeSchemeId, setActiveSchemeId] = useState<string>('rokusho');
  const [matrixMode, setMatrixMode] = useState(false);
  const [breachState, setBreachState] = useState<{ id: number; entering: boolean } | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [lanternMode, setLanternMode] = useState(false);
  const exitLanternMode = useCallback(() => setLanternMode(false), []);

  useEffect(() => {
    console.info(
      '%c闇に沈む%c  The motto is not just decoration. Click it like you mean it, three times.',
      'color:#2dd4b5;font-size:14px;font-weight:700',
      'color:inherit',
    );
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('matrix', matrixMode);
    if (matrixMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
  }, [matrixMode, theme]);

  // Apply or clear live Zenith/Koi accent across CSS custom properties (Matrix mode always owns #00ff41)
  useEffect(() => {
    const root = document.documentElement;
    if (matrixMode || !liveSiteAccentHex) {
      root.style.removeProperty('--accent');
      root.style.removeProperty('--accent-hover');
      root.style.removeProperty('--accent-soft');
      root.style.removeProperty('--accent-ink');
      return;
    }
    root.style.setProperty('--accent', liveSiteAccentHex);
    root.style.setProperty('--accent-hover', liveSiteAccentHex);
    root.style.setProperty(
      '--accent-soft',
      hexWithAlpha(liveSiteAccentHex, theme === 'dark' ? 0.16 : 0.11),
    );
    root.style.setProperty('--accent-ink', computeAccentInk(liveSiteAccentHex));
  }, [liveSiteAccentHex, matrixMode, theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteInitialQuery('');
        setPaletteOpen((prev) => !prev);
        return;
      }

      // Vim-native ':' trigger when not typing inside an input/textarea/editable element
      if (event.key === ':' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
        if (!isEditable && !selectedProject && !paletteOpen) {
          event.preventDefault();
          setPaletteInitialQuery(':');
          setPaletteOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, selectedProject]);

  useEffect(() => {
    const onScroll = () => {
      const shouldShow = window.scrollY > 180;
      setShowScrollTop((prev) => (prev === shouldShow ? prev : shouldShow));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const runCircularViewTransition = (update: () => void, origin?: { x: number; y: number }) => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vtDoc = document as ViewTransitionDoc;

    if (!isMobile && !reducedMotion && typeof vtDoc.startViewTransition === 'function') {
      const x = origin?.x ?? window.innerWidth - 48;
      const y = origin?.y ?? window.innerHeight - 48;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const transition = vtDoc.startViewTransition(() => {
        flushSync(update);
      });

      void transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 520,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {
          // Ignore interrupted view transitions
        });
      return true;
    }

    update();
    return false;
  };

  const applyTheme = (next: 'light' | 'dark', origin?: { x: number; y: number }) => {
    if (next === theme && !matrixMode) return;
    const usedVt = runCircularViewTransition(() => {
      setMatrixMode(false);
      setTheme(next);
      document.documentElement.classList.remove('matrix');
      document.documentElement.classList.toggle('dark', next === 'dark');
    }, origin);

    if (!usedVt && !isMobile) {
      setInkWashKey((k) => k + 1);
    }
  };

  const toggleTheme = (event?: MouseEvent<HTMLButtonElement>) => {
    const origin = event ? { x: event.clientX, y: event.clientY } : undefined;
    if (matrixMode) {
      applyTheme(theme, origin);
      return;
    }
    applyTheme(theme === 'light' ? 'dark' : 'light', origin);
  };

  const handleSelectZenithVariant = (variant: ZenithVariant) => {
    setSelectedZenithVariant(variant);
    if (!shouldApplySiteAccentOnVariantSelect(isMobile)) {
      return;
    }
    const currentEffectiveScheme = matrixMode ? 'matrix' : activeSchemeId;
    const nextScheme = toggleZenithSiteScheme(currentEffectiveScheme, variant.id);
    setMatrixMode(false);
    document.documentElement.classList.remove('matrix');
    if (nextScheme === 'rokusho') {
      setLiveSiteAccentHex(null);
      setActiveSchemeId('rokusho');
    } else {
      setLiveSiteAccentHex(variant.accent);
      setActiveSchemeId(variant.id);
    }
  };

  const handleSelectKoiScheme = (schemeId: KoiSchemeId, origin: { x: number; y: number }) => {
    if (isMobile) return;
    const applyKoiPalette = () => {
      setMatrixMode(false);
      document.documentElement.classList.remove('matrix');
      if (schemeId === 'rokusho') {
        setLiveSiteAccentHex(null);
        setActiveSchemeId('rokusho');
        return;
      }
      const matched = ZENITH_VARIANTS.find((v) => v.id === schemeId);
      if (matched) {
        setSelectedZenithVariant(matched);
        setLiveSiteAccentHex(matched.accent);
        setActiveSchemeId(matched.id);
      }
    };

    runCircularViewTransition(applyKoiPalette, origin);
  };

  const handleResetAccent = () => {
    setMatrixMode(false);
    document.documentElement.classList.remove('matrix');
    setLiveSiteAccentHex(null);
    setActiveSchemeId('rokusho');
  };

  const handleTriggerCyberpunk = () => {
    // PC / desktop only easter egg
    if (isMobile || window.innerWidth < 768 || breachState) return;
    const entering = !matrixMode;
    playMatrixBreach(entering, soundEnabled);

    document.body.classList.add('matrix-glitch-shake');
    window.setTimeout(() => document.body.classList.remove('matrix-glitch-shake'), 460);

    setBreachState({ id: Date.now(), entering });
  };

  const toggleLanternMode = () => {
    if (!lanternMode) playEnsoBell(soundEnabled);
    setLanternMode(!lanternMode);
  };

  const scrollToConnect = () => {
    document.getElementById('connect')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpInstantlyToTop = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-theme={theme}
        data-matrix={matrixMode ? 'true' : 'false'}
        data-active-scheme={matrixMode ? 'matrix' : activeSchemeId}
        data-accent-override={matrixMode ? 'matrix' : liveSiteAccentHex ? 'custom' : 'rokusho'}
        className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors duration-300"
      >
        {/* Subtle CRT phosphor scanlines overlay when Matrix kernel mode is active */}
        {matrixMode && (
          <div
            aria-hidden="true"
            className="matrix-scanlines pointer-events-none fixed inset-0 z-40 opacity-75"
          />
        )}

        {/* Full-Screen Cinematic Matrix Breach Transition */}
        {breachState && (
          <MatrixBreachTransition
            key={breachState.id}
            entering={breachState.entering}
            onSwapTheme={() => {
              const entering = breachState.entering;
              setMatrixMode(entering);
              document.documentElement.classList.toggle('matrix', entering);
              if (entering) {
                document.documentElement.classList.add('dark');
              } else {
                document.documentElement.classList.toggle('dark', theme === 'dark');
              }
              jumpInstantlyToTop();
            }}
            onComplete={() => {
              setBreachState(null);
              if (window.scrollY > 4) {
                jumpInstantlyToTop();
              }
            }}
          />
        )}

        {/* 闇に沈む lantern easter egg (triple-click the hero motto) */}
        <AnimatePresence>
          {lanternMode && <DarknessLantern onExit={exitLanternMode} />}
        </AnimatePresence>

        {/* Fallback Ink-Wash Radial Sweep Overlay when View Transitions API is unavailable */}
        <AnimatePresence>
          {!isMobile && inkWashKey > 0 && (
            <motion.div
              key={inkWashKey}
              aria-hidden="true"
              initial={{ opacity: 0.3, scale: 0.15 }}
              animate={{ opacity: 0, scale: 2.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              onAnimationComplete={() => setInkWashKey(0)}
              className="pointer-events-none fixed inset-0 z-50 m-auto h-[72vmax] w-[72vmax] rounded-full"
              style={{
                background:
                  theme === 'dark'
                    ? 'radial-gradient(circle, rgba(45,212,181,0.26) 0%, rgba(7,9,11,0.85) 55%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(11,110,94,0.2) 0%, rgba(247,248,247,0.88) 55%, transparent 72%)',
              }}
            />
          )}
        </AnimatePresence>

        <Header
          theme={matrixMode ? 'dark' : theme}
          onToggleTheme={() => toggleTheme()}
          onContactClick={scrollToConnect}
        />

        <ScrollSpine />

        <main>
          <HeroSection
            theme={theme}
            matrixMode={matrixMode}
            accentHex={matrixMode ? null : liveSiteAccentHex}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onSelectKoiScheme={handleSelectKoiScheme}
            onOpenCommandPalette={() => {
              setPaletteInitialQuery('');
              setPaletteOpen(true);
            }}
            onSinkIntoDarkness={toggleLanternMode}
          />
          <WorkSection onSelectProject={setSelectedProject} />
          <InteractiveLab
            activeTab={labTab}
            onTabChange={setLabTab}
            selectedZenithVariant={selectedZenithVariant}
            activeSiteSchemeId={matrixMode ? 'matrix' : activeSchemeId}
            onSelectZenithVariant={handleSelectZenithVariant}
            onTriggerCyberpunk={handleTriggerCyberpunk}
          />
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
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] shadow-md transition-colors hover:border-[var(--accent)] md:min-h-0 md:bg-[var(--bg-elevated)]/92 md:shadow-lg md:backdrop-blur-md"
              >
                <ArrowUp className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span className="font-jp">上</span>
                <span>Top</span>
              </motion.button>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            onClick={(e) => toggleTheme(e)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            aria-label={
              matrixMode
                ? 'Exit Matrix mode and restore theme'
                : theme === 'light'
                  ? 'Switch to Sumi Night mode'
                  : 'Switch to Washi Day mode'
            }
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] shadow-md transition-colors hover:border-[var(--accent)] md:min-h-0 md:bg-[var(--bg-elevated)]/92 md:shadow-lg md:backdrop-blur-md"
          >
            {matrixMode ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span className="font-mono">EXIT</span>
              </>
            ) : theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span className="font-jp">夜</span>
                <span>Sumi</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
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
          <CommandPalette
            open={paletteOpen}
            initialQuery={paletteInitialQuery}
            theme={theme}
            soundEnabled={soundEnabled}
            hasCustomAccent={liveSiteAccentHex !== null || matrixMode}
            onSetTheme={(next) => applyTheme(next)}
            onToggleTheme={() => toggleTheme()}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onResetAccent={handleResetAccent}
            onClose={() => setPaletteOpen(false)}
            onSelectProject={setSelectedProject}
            onJumpLab={setLabTab}
          />
        )}
      </div>
    </MotionConfig>
  );
}
