import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Copy, Moon, RotateCcw, Search, Sun, Volume2, VolumeX, X } from 'lucide-react';
import { PROFILE, PROJECTS, type ProjectItem } from '../data/samonideData';
import { paletteIndexAfterKey, parseVimCommand } from '../utils/portfolioLogic';
import { useDialogTrap } from '../utils/useDialogTrap';
import type { LabTab } from './InteractiveLab';

interface CommandPaletteProps {
  open: boolean;
  initialQuery?: string;
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  hasCustomAccent: boolean;
  onSetTheme: (next: 'light' | 'dark') => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onResetAccent: () => void;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onJumpLab: (tab: LabTab) => void;
}

interface PaletteAction {
  id: string;
  group: string;
  label: string;
  meta: string;
  run: () => void;
}

export function CommandPalette({
  open,
  initialQuery = '',
  theme,
  soundEnabled,
  hasCustomAccent,
  onSetTheme,
  onToggleTheme,
  onToggleSound,
  onResetAccent,
  onClose,
  onSelectProject,
  onJumpLab,
}: CommandPaletteProps) {
  const [query, setQuery] = useState(initialQuery);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useDialogTrap(containerRef, onClose);

  useLayoutEffect(() => {
    if (open) {
      setQuery(initialQuery);
      setCopiedEmail(false);
      setActiveIndex(0);
      const el = inputRef.current;
      if (el) {
        el.focus();
        const len = initialQuery.length;
        el.setSelectionRange(len, len);
      }
    }
  }, [open, initialQuery]);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const vimMatch = useMemo(() => parseVimCommand(query), [query]);

  const runVimAction = () => {
    if (!vimMatch) return false;
    switch (vimMatch.type) {
      case 'theme':
        onSetTheme(vimMatch.value);
        break;
      case 'sound':
        onToggleSound();
        break;
      case 'navigate':
        if (vimMatch.target === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(vimMatch.target)?.scrollIntoView({ behavior: 'smooth' });
        }
        break;
      case 'lab':
        onJumpLab(vimMatch.tab);
        document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' });
        break;
      case 'reset-accent':
        onResetAccent();
        break;
    }
    onClose();
    return true;
  };

  const actions = useMemo<PaletteAction[]>(() => {
    const navActions: PaletteAction[] = [
      {
        id: 'toggle-theme',
        group: 'Appearance',
        label:
          theme === 'light'
            ? 'Switch to Sumi Night (夜 · Dark Mode)'
            : 'Switch to Washi Day (昼 · Light Mode)',
        meta: theme === 'light' ? ':dark' : ':light',
        run: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'toggle-sound',
        group: 'Sanctuary Audio',
        label: soundEnabled ? 'Mute Pentatonic Zen Chimes' : 'Enable Pentatonic Zen Chimes',
        meta: ':sound',
        run: () => {
          onToggleSound();
          onClose();
        },
      },
      ...(hasCustomAccent
        ? [
            {
              id: 'reset-accent',
              group: 'Appearance',
              label: 'Reset Accent to Rokushō Verdigris',
              meta: ':reset',
              run: () => {
                onResetAccent();
                onClose();
              },
            },
          ]
        : []),
      {
        id: 'nav-work',
        group: 'Navigate',
        label: 'Selected Work',
        meta: ':work',
        run: () => {
          onClose();
          document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      {
        id: 'nav-lab-zenith',
        group: 'Interactive Lab',
        label: 'Open Zenith 8-Variant Colorscheme Studio',
        meta: ':zenith',
        run: () => {
          onJumpLab('zenith');
          onClose();
          document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      {
        id: 'nav-lab-gitterra',
        group: 'Interactive Lab',
        label: 'Launch GitTerra 3D Repository City',
        meta: 'Three.js 3D',
        run: () => {
          onJumpLab('gitterra');
          onClose();
          document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      {
        id: 'nav-lab-timesense',
        group: 'Interactive Lab',
        label: 'Launch Timesense.nvim Complexity Analyzer',
        meta: ':timesense',
        run: () => {
          onJumpLab('timesense');
          onClose();
          document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      {
        id: 'nav-lab-typing',
        group: 'Interactive Lab',
        label: 'Open Typing Speed Lab',
        meta: ':typing',
        run: () => {
          onJumpLab('typing');
          onClose();
          document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      {
        id: 'nav-craft',
        group: 'Navigate',
        label: 'Environment & Dotfiles Blueprints',
        meta: ':craft',
        run: () => {
          onClose();
          document.getElementById('craft')?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      {
        id: 'copy-email',
        group: 'Quick Action',
        label: `Copy email (${PROFILE.email})`,
        meta: copiedEmail ? 'Copied' : 'Clipboard',
        run: async () => {
          try {
            await navigator.clipboard.writeText(PROFILE.email);
          } catch {
            return;
          }
          setCopiedEmail(true);
          if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
          closeTimerRef.current = window.setTimeout(onClose, 600);
        },
      },
    ];

    const projectActions: PaletteAction[] = PROJECTS.map((project) => ({
      id: `proj-${project.id}`,
      group: 'Case Studies',
      label: project.title,
      meta: `${project.language} · ${project.repoName}`,
      run: () => {
        onClose();
        onSelectProject(project);
      },
    }));

    return [...navActions, ...projectActions];
  }, [
    copiedEmail,
    hasCustomAccent,
    onClose,
    onJumpLab,
    onResetAccent,
    onSelectProject,
    onToggleSound,
    onToggleTheme,
    soundEnabled,
    theme,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q === ':') return actions;
    const cleanQ = q.startsWith(':') ? q.slice(1) : q;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(cleanQ) ||
        a.meta.toLowerCase().includes(q) ||
        a.meta.toLowerCase().includes(cleanQ) ||
        a.group.toLowerCase().includes(cleanQ),
    );
  }, [actions, query]);

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && vimMatch) {
      event.preventDefault();
      runVimAction();
      return;
    }
    const next = paletteIndexAfterKey(event.key, activeIndex, filtered.length);
    if (next === null) return;
    event.preventDefault();
    if (event.key === 'Enter') {
      void filtered[next]?.run();
    } else {
      setActiveIndex(next);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Quick command palette"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            ref={containerRef}
            tabIndex={-1}
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[var(--line-hairline)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
              <label htmlFor="command-palette-input" className="sr-only">
                Jump to project, lab module, theme, or Vim command
              </label>
              <input
                ref={inputRef}
                id="command-palette-input"
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search or type :dark, :light, :work, :zenith, :typing..."
                aria-activedescendant={
                  filtered.length > 0
                    ? `palette-item-${filtered[Math.min(activeIndex, filtered.length - 1)].id}`
                    : undefined
                }
                className="w-full bg-transparent font-mono text-sm text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {vimMatch && (
              <div className="flex items-center justify-between border-b border-[var(--line-hairline)] bg-[var(--accent-soft)] px-4 py-2 font-mono text-xs text-[var(--accent)]">
                <span>Press Enter to run {query.trim()}</span>
                <span>ex mode</span>
              </div>
            )}

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 && !vimMatch ? (
                <p className="px-3 py-8 text-center text-xs text-[var(--ink-muted)]">
                  No matching commands for “{query}”. Try :dark, :light, :work, or :zenith.
                </p>
              ) : (
                filtered.map((item, index) => (
                  <button
                    key={item.id}
                    id={`palette-item-${item.id}`}
                    type="button"
                    onClick={item.run}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-surface)] ${
                      index === activeIndex ? 'bg-[var(--bg-surface)]' : ''
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-[var(--ink-primary)]">{item.label}</p>
                      <p className="text-[11px] text-[var(--ink-muted)]">{item.group}</p>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-secondary)]">
                      <span>{item.meta}</span>
                      {item.id === 'toggle-theme' ? (
                        theme === 'light' ? (
                          <Moon className="h-3.5 w-3.5 text-[var(--accent)]" />
                        ) : (
                          <Sun className="h-3.5 w-3.5 text-[var(--accent)]" />
                        )
                      ) : item.id === 'toggle-sound' ? (
                        soundEnabled ? (
                          <Volume2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                        ) : (
                          <VolumeX className="h-3.5 w-3.5" />
                        )
                      ) : item.id === 'reset-accent' ? (
                        <RotateCcw className="h-3.5 w-3.5 text-[var(--accent)]" />
                      ) : item.id === 'copy-email' ? (
                        copiedEmail ? (
                          <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" />
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
