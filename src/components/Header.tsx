import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { PROFILE } from '../data/samonideData';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onContactClick: () => void;
}

const NAV_LINKS = [
  { href: '#work', label: 'Work' },
  { href: '#lab', label: 'Lab' },
  { href: '#craft', label: 'Craft' },
  { href: '#connect', label: 'Connect' },
];

export function Header({ theme, onToggleTheme, onContactClick }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line-hairline)] bg-[var(--bg-canvas)]/96 transition-colors duration-300 md:bg-[var(--bg-canvas)]/88 md:backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-8 px-5 sm:h-16 sm:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          className="font-display text-base font-bold tracking-[0.18em] text-[var(--ink-primary)] whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-75"
        >
          {PROFILE.brand}
        </a>

        {/* Zone 2: 5 concise single-line text links */}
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
            className="cursor-pointer rounded-md bg-[var(--ink-primary)] px-4 py-2 text-xs font-semibold tracking-wide text-[var(--bg-canvas)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--vermilion)] hover:text-[#FAF7F1]"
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
          className="flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-primary)] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-[var(--line-hairline)] bg-[var(--bg-elevated)] px-5 py-4 md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center text-base font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
              >
                {link.label}
              </a>
            ))}

            <button
              type="button"
              onClick={() => {
                onToggleTheme();
                setMobileOpen(false);
              }}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[var(--line-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)]"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-4 w-4 text-[var(--vermilion)]" aria-hidden="true" />
                  <span>Switch to Sumi Night (夜)</span>
                </>
              ) : (
                <>
                  <Sun className="h-4 w-4 text-[var(--vermilion)]" aria-hidden="true" />
                  <span>Switch to Washi Day (昼)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onContactClick();
              }}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-md bg-[var(--vermilion)] px-4 py-2.5 text-sm font-semibold text-[#FAF7F1]"
            >
              Get in touch
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
