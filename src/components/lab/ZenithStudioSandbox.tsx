import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy } from 'lucide-react';
import { ZENITH_VARIANTS, type ZenithVariant } from '../../data/samonideData';
import { useIsMobile } from '../../utils/useIsMobile';

interface ZenithStudioSandboxProps {
  selectedVariant: ZenithVariant;
  activeSiteSchemeId: string;
  onSelectVariant: (variant: ZenithVariant) => void;
}

export function ZenithStudioSandbox({
  selectedVariant,
  activeSiteSchemeId,
  onSelectVariant,
}: ZenithStudioSandboxProps) {
  const isMobile = useIsMobile();
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }
    setCopiedHex(value);
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopiedHex(null), 1500);
  };

  const swatches = [
    { label: 'Canvas', hex: selectedVariant.bg },
    { label: 'Surface', hex: selectedVariant.surface },
    { label: 'Foreground', hex: selectedVariant.fg },
    { label: 'Keyword', hex: selectedVariant.keyword },
    { label: 'Function', hex: selectedVariant.func },
    { label: 'String', hex: selectedVariant.string },
    { label: 'Number', hex: selectedVariant.number },
    { label: 'Accent', hex: selectedVariant.accent },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            Zenith 8-Variant Colorscheme Studio
          </h3>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {isMobile
              ? 'Swipe through all 8 published VS Code palettes to inspect live syntax tokens.'
              : 'Click any VS Code variant to tint this site — click the active variant again to restore the primary scheme.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleCopy('ext install TheSamonide.zenith-theme')}
          className="inline-flex min-h-[42px] max-w-full cursor-pointer items-center gap-2 self-start overflow-x-auto rounded-md border border-[var(--line-strong)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs text-[var(--ink-primary)] whitespace-nowrap transition-colors hover:border-[var(--accent)] sm:min-h-[40px]"
        >
          {copiedHex === 'ext install TheSamonide.zenith-theme' ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Copied install command</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span>ext install TheSamonide.zenith-theme</span>
            </>
          )}
        </button>
      </div>

      {/* 8 Variant Selector Buttons — horizontal snap ribbon on mobile, clean grid on tablet/desktop */}
      <div
        role="group"
        aria-label="Zenith colorscheme variants"
        className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0 lg:grid-cols-8"
      >
        {ZENITH_VARIANTS.map((variant) => {
          const isLiveOnSite = !isMobile && activeSiteSchemeId === variant.id;
          const isPreviewed = selectedVariant.id === variant.id;
          const isHighlighted = isMobile ? isPreviewed : isLiveOnSite;
          return (
            <motion.button
              key={variant.id}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectVariant(variant)}
              aria-pressed={isHighlighted}
              className={`flex min-w-[104px] shrink-0 snap-start cursor-pointer flex-col items-start rounded-lg border p-3 text-left transition-colors sm:min-w-0 ${
                isHighlighted
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : isPreviewed
                    ? 'border-[var(--line-strong)] bg-[var(--bg-surface)]'
                    : 'border-[var(--line-hairline)] bg-[var(--bg-surface)] hover:border-[var(--line-strong)]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="h-3 w-3 rounded-sm border border-black/20 dark:border-white/15"
                  style={{ backgroundColor: variant.bg }}
                />
                <span
                  className="h-3 w-3 rounded-sm"
                  style={{ backgroundColor: variant.keyword }}
                />
                <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: variant.func }} />
              </div>
              <span className="mt-2.5 text-xs font-semibold text-[var(--ink-primary)]">
                {variant.name}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Live Re-Skinned Editor Preview + Token Inspector */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div
          data-testid="zenith-preview-buffer"
          data-variant={selectedVariant.id}
          className="overflow-hidden rounded-xl border transition-colors duration-300 lg:col-span-8"
          style={{
            backgroundColor: selectedVariant.bg,
            borderColor: selectedVariant.border,
            color: selectedVariant.fg,
          }}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b px-4 py-2.5 font-mono text-xs"
            style={{
              backgroundColor: selectedVariant.surface,
              borderColor: selectedVariant.border,
              color: selectedVariant.muted,
            }}
          >
            <span>colors/caelestia.lua — Zenith {selectedVariant.name}</span>
            <span>{selectedVariant.mood}</span>
          </div>

          <pre className="overflow-x-auto p-5 font-mono text-xs leading-7 sm:text-[13px]">
            <code>
              <span style={{ color: selectedVariant.muted }}>
                -- Live wallpaper-reactive Neovim theme bridge{'\n'}
              </span>
              <span style={{ color: selectedVariant.keyword }}>local</span> M = {'{}\n'}
              <span style={{ color: selectedVariant.keyword }}>local</span> palette = {'{\n'}
              {'  '}bg = <span style={{ color: selectedVariant.string }}>"{selectedVariant.bg}"</span>,{'\n'}
              {'  '}accent ={' '}
              <span style={{ color: selectedVariant.string }}>"{selectedVariant.accent}"</span>,{'\n'}
              {'  '}plugins = <span style={{ color: selectedVariant.number }}>51</span>,{'\n'}
              {'}\n\n'}
              <span style={{ color: selectedVariant.keyword }}>function</span>{' '}
              <span style={{ color: selectedVariant.func }}>M.apply</span>(variant){'\n'}
              {'  '}vim.g.colors_name ={' '}
              <span style={{ color: selectedVariant.string }}>
                "zenith-{selectedVariant.id}"
              </span>
              {'\n'}
              {'  '}vim.api.<span style={{ color: selectedVariant.func }}>nvim_set_hl</span>(
              <span style={{ color: selectedVariant.number }}>0</span>,{' '}
              <span style={{ color: selectedVariant.string }}>"Normal"</span>, {'{'} bg = palette.bg{' '}
              {'}'}){'\n'}
              {'  '}
              <span style={{ color: selectedVariant.keyword }}>return</span> variant or{' '}
              <span style={{ color: selectedVariant.string }}>"{selectedVariant.name}"</span>
              {'\n'}
              <span style={{ color: selectedVariant.keyword }}>end</span>
            </code>
          </pre>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:col-span-4">
          {swatches.map((swatch) => {
            const isCopied = copiedHex === swatch.hex;
            return (
              <button
                key={swatch.label}
                type="button"
                onClick={() => handleCopy(swatch.hex)}
                aria-label={`Copy ${swatch.label} color ${swatch.hex}`}
                className="flex cursor-pointer flex-col justify-between rounded-xl border border-[var(--line-hairline)] bg-[var(--bg-surface)] p-3 text-left transition-colors hover:border-[var(--accent)]"
              >
                <div
                  className="h-7 w-full rounded-md border border-black/15 dark:border-white/10"
                  style={{ backgroundColor: swatch.hex }}
                />
                <div className="mt-2.5 flex items-center justify-between gap-1">
                  <span className="text-[11px] text-[var(--ink-muted)]">{swatch.label}</span>
                  <span className="font-mono text-[11px] font-medium text-[var(--ink-primary)]">
                    {isCopied ? 'Copied' : swatch.hex}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
