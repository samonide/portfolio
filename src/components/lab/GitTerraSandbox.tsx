import { useState } from 'react';
import { ExternalLink, Github, Loader2, RotateCcw } from 'lucide-react';

const GITTERRA_LIVE_URL = 'https://samonide.github.io/GitTerra/';
const GITTERRA_REPO_URL = 'https://github.com/samonide/GitTerra';

const SHORTCUTS = [
  { key: '1–4', label: 'Obsidian · Gallery · Blueprint · Risograph' },
  { key: '⌘K / /', label: 'Load any public GitHub repo' },
  { key: 'Drag / Scroll', label: 'Orbit & zoom 3D diorama' },
  { key: 'H', label: 'Toggle Zen HUD' },
];

export function GitTerraSandbox() {
  const [reloadNonce, setReloadNonce] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const handleReload = () => {
    setLoaded(false);
    setReloadNonce((n) => n + 1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            GitTerra 3D Repository City
          </h3>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Interactive Three.js brutalist city diorama — orbit the codebase, inspect language
            typologies, or press <kbd className="rounded border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink-primary)]">/</kbd> inside the viewport to load any public GitHub repo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReload}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] whitespace-nowrap transition-colors hover:border-[var(--vermilion)]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
            <span>Reload</span>
          </button>

          <a
            href={GITTERRA_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] whitespace-nowrap transition-colors hover:border-[var(--vermilion)]"
          >
            <Github className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
            <span>Source</span>
          </a>

          <a
            href={GITTERRA_LIVE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[var(--ink-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bg-canvas)] whitespace-nowrap transition-colors hover:bg-[var(--vermilion)] hover:text-[#FAF7F1]"
          >
            <span>Open full screen</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Live Interactive Three.js Diorama Frame */}
      <div className="relative h-[460px] w-full overflow-hidden rounded-xl border border-[var(--line-hairline)] bg-[#0E1117] sm:h-[560px] lg:h-[620px]">
        {!loaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#0E1117]">
            <img
              src="/images/gitterra.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-25 blur-[2px]"
            />
            <div className="relative z-10 flex items-center gap-2.5 rounded-lg border border-white/15 bg-black/70 px-4 py-2.5 font-mono text-xs text-[#F4F1EA] backdrop-blur-md">
              <Loader2 className="h-4 w-4 animate-spin text-[#E53E30]" aria-hidden="true" />
              <span>Initializing GitTerra 3D diorama…</span>
            </div>
          </div>
        )}

        <iframe
          key={reloadNonce}
          src={GITTERRA_LIVE_URL}
          title="GitTerra — Interactive 3D GitHub Repository City Diorama"
          loading="lazy"
          allow="clipboard-write; fullscreen"
          onLoad={() => setLoaded(true)}
          className="h-full w-full border-0"
        />
      </div>

      {/* Keyboard & Interaction Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--line-hairline)] pt-4 text-xs text-[var(--ink-muted)]">
        {SHORTCUTS.map((item) => (
          <div key={item.key} className="inline-flex items-center gap-2">
            <kbd className="rounded border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-primary)]">
              {item.key}
            </kbd>
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
