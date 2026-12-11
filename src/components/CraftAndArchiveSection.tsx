import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Copy } from 'lucide-react';
import { CRAFT_PILLARS } from '../data/samonideData';
import { ZenBrushRule, ZenSectionBackdrop } from './ZenSectionBackdrop';

export function CraftAndArchiveSection() {
  const [expandedIndex, setExpandedIndex] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const handleCopySnippet = async (index: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      return;
    }
    setCopiedIndex(index);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopiedIndex(null), 1600);
  };

  return (
    <section
      id="craft"
      className="relative scroll-mt-20 overflow-hidden border-b border-[var(--line-hairline)] py-16 lg:py-20"
    >
      <ZenSectionBackdrop kanji="道" />
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-4"
          >
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              <span className="font-jp font-semibold text-[var(--accent)]">三 · 匠心之道</span>
              <span className="mx-2" aria-hidden="true">·</span>
              Environment & Craft
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              How the workspace is engineered.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              From Arch Linux tiling compositors to a plain 51-plugin Neovim configuration, every
              layer is built for tactile speed, minimal visual friction, and complete local
              ownership.
            </p>
            <p className="mt-4 font-mono text-xs text-[var(--ink-muted)]">
              Select any layer to inspect the live dotfiles blueprint.
            </p>
            <ZenBrushRule className="mt-5 lg:hidden" />
          </motion.div>

          <div className="divide-y divide-[var(--line-hairline)] border-t border-[var(--line-hairline)] lg:col-span-8 lg:border-t-0">
            {CRAFT_PILLARS.map((pillar, idx) => {
              const isOpen = expandedIndex === pillar.index;
              const isCopied = copiedIndex === pillar.index;
              return (
                <motion.article
                  key={pillar.index}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="py-5 first:pt-0"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`craft-blueprint-${pillar.index}`}
                    onClick={() => setExpandedIndex(isOpen ? null : pillar.index)}
                    className="group grid w-full cursor-pointer grid-cols-1 gap-3.5 text-left sm:grid-cols-12"
                  >
                    <div className="flex items-baseline gap-3 sm:col-span-4">
                      <span className="font-jp text-lg font-semibold text-[var(--accent)]">
                        {pillar.kanji}
                      </span>
                      <div>
                        <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
                          {pillar.index}.
                        </span>
                        <h3 className="mt-0.5 font-display text-lg font-semibold text-[var(--ink-primary)] transition-colors group-hover:text-[var(--accent)]">
                          {pillar.title}
                        </h3>
                      </div>
                    </div>
                    <div className="sm:col-span-8">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {pillar.summary}
                        </p>
                        <ChevronDown
                          className={`mt-1 h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 group-hover:text-[var(--accent)] ${
                            isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-2.5 font-mono text-xs text-[var(--ink-muted)]">
                        {pillar.details.join(' · ')}
                      </p>
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`craft-blueprint-${pillar.index}`}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 overflow-hidden rounded-xl border border-[var(--line-hairline)] bg-[var(--bg-code)] text-[#EEF4F2] sm:ml-[calc(33.333%+0.5rem)]">
                          <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                            <span className="font-mono text-[11px] text-[#9BB0AC]">
                              {pillar.snippetLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopySnippet(pillar.index, pillar.snippetCode)}
                              aria-label={`Copy ${pillar.snippetLabel}`}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 font-mono text-[11px] text-[#DCEAE6] transition-colors hover:bg-white/10"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3 w-3 text-[#2DD4B5]" aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#E3EEEC]">
                            <code>{pillar.snippetCode}</code>
                          </pre>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
