import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { PROFILE } from '../data/samonideData';
import { useDialogTrap } from '../utils/useDialogTrap';
import { HankoSeal } from './HankoSeal';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onContactClick: () => void;
}

const NAV_LINKS = [
  { href: '#work', index: '01', kanji: '作', label: 'Work', hint: 'Open-source tools' },
  { href: '#lab', index: '02', kanji: '技', label: 'Lab', hint: 'Live sandboxes' },
  { href: '#craft', index: '03', kanji: '道', label: 'Craft', hint: 'Arch & Neovim' },
  { href: '#connect', index: '04', kanji: '縁', label: 'Connect', hint: 'Links & note' },
];

interface MobileShojiDrawerProps {
  theme: 'light' | 'dark';
  onClose: () => void;
  onToggleTheme: () => void;
  onContactClick: () => void;
}

function MobileShojiDrawer({
  theme,
  onClose,
  onToggleTheme,
  onContactClick,
}: MobileShojiDrawerProps) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  useDialogTrap(drawerRef, onClose);

  const handleNavClick = (href: string) => {
    onClose();
    const id = href.replace('#', '');
    window.requestAnimationFrame(() => {
      const target = document.getElementById(id);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      {/* Sumi ink dimmed backdrop */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        onClick={onClose}
        className="fixed inset-0 bg-[#07090b]/45 backdrop-blur-[3px]"
      />

      {/* Right-Edge Shoji Slide-Over Panel */}
      <motion.div
        ref={drawerRef}
        id="mobile-navigation-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation menu"
        tabIndex={-1}
        initial={{ x: '100%' }}
        animate={{ x: '0%' }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 right-0 flex h-[100dvh] w-[82vw] max-w-[320px] flex-col justify-between overflow-y-auto border-l border-[var(--line-strong)] bg-[var(--bg-canvas)] washi-texture shadow-2xl will-change-transform focus:outline-none"
      >
        {/* Subtle vertical calligraphic watermark on the shoji screen */}
        <span
          aria-hidden="true"
          className="vertical-jp font-jp pointer-events-none absolute right-3 bottom-24 text-5xl font-bold tracking-[0.22em] text-[var(--ink-primary)] opacity-[0.045] select-none"
        >
          墨韻目次
        </span>

        {/* Delicate vertical Rokusho ink rail along the left edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 h-full w-[2px] bg-gradient-to-b from-[var(--accent)]/60 via-[var(--accent)]/15 to-transparent"
        />

        {/* Top Drawer Bar */}
        <div>
          <div className="flex h-14 items-center justify-between border-b border-[var(--line-hairline)] px-5">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-sm font-bold tracking-[0.18em] text-[var(--ink-primary)]">
                {PROFILE.brand}
              </span>
              <span className="font-jp text-xs font-medium text-[var(--accent)]">目次</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[var(--line-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] transition-transform active:scale-92"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>

          {/* Editorial Chapter Index */}
          <nav
            aria-label="Mobile navigation"
            className="divide-y divide-[var(--line-hairline)] px-5 pt-2"
          >
            {NAV_LINKS.map((link, idx) => (
              <motion.a
                key={link.href}
                href={link.href}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.28,
                  delay: 0.06 + idx * 0.045,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.href);
                }}
                className="group flex min-h-[60px] items-center justify-between gap-3 py-3.5 transition-colors active:opacity-75"
              >
                <div className="flex items-baseline gap-3.5">
                  <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                    {link.index}
                  </span>
                  <span className="font-jp text-base font-semibold text-[var(--accent)]">
                    {link.kanji}
                  </span>
                  <div>
                    <span className="block font-display text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
                      {link.label}
                    </span>
                    <span className="block text-[11px] text-[var(--ink-muted)]">{link.hint}</span>
                  </div>
                </div>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 group-active:translate-x-0.5 group-active:-translate-y-0.5 group-active:text-[var(--accent)]"
                  aria-hidden="true"
                />
              </motion.a>
            ))}
          </nav>
        </div>

        {/* Bottom Actions + Quiet Craft Signature */}
        <div className="relative z-10 border-t border-[var(--line-hairline)] bg-[var(--bg-elevated)]/90 px-5 py-5">
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                onToggleTheme();
                onClose();
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-lg border border-[var(--line-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium text-[var(--ink-primary)] transition-colors active:scale-[0.98]"
            >
              <span className="flex items-center gap-2.5">
                {theme === 'light' ? (
                  <Moon className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                ) : (
                  <Sun className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                )}
                <span>{theme === 'light' ? 'Sumi Night mode' : 'Washi Day mode'}</span>
              </span>
              <span className="font-jp text-xs font-semibold text-[var(--accent)]">
                {theme === 'light' ? '夜' : '昼'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                window.requestAnimationFrame(() => onContactClick());
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-transform active:scale-[0.98]"
            >
              <span>Get in touch</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[var(--line-hairline)] pt-3.5">
            <div className="text-[11px] text-[var(--ink-muted)]">
              <p className="font-mono text-[var(--ink-secondary)]">{PROFILE.domain}</p>
              <p className="font-jp mt-0.5 text-[10px] text-[var(--accent)]">{PROFILE.mottoJp}</p>
            </div>
            <HankoSeal characters={['墨', '印']} size="sm" label="Samonide mineral seal" />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function Header({ theme, onToggleTheme, onContactClick }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line-hairline)] bg-[var(--bg-canvas)]/94 backdrop-blur-md transition-colors duration-300 md:bg-[var(--bg-canvas)]/88">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-8 px-5 sm:h-16 sm:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          className="font-display text-base font-bold tracking-[0.18em] text-[var(--ink-primary)] whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-75"
        >
          {PROFILE.brand}
        </a>

        {/* Zone 2: Concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--ink-secondary)]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--ink-primary)] after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-0 after:bg-[var(--vermilion)] after:transition-all after:duration-200 hover:after:w-full"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={onContactClick}
            className="cursor-pointer rounded-md bg-[var(--ink-primary)] px-4 py-2 text-xs font-semibold tracking-wide text-[var(--bg-canvas)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
          >
            Get in touch
          </button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-[var(--ink-primary)] transition-transform active:scale-92 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Portal-mounted Shoji Slide-Over Side Menu (never shifts page layout) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {mobileOpen && (
              <MobileShojiDrawer
                theme={theme}
                onClose={() => setMobileOpen(false)}
                onToggleTheme={onToggleTheme}
                onContactClick={onContactClick}
              />
            )}
          </AnimatePresence>,
          document.body,
        )}
    </header>
  );
}
