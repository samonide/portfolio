import { motion } from 'motion/react';
import { CRAFT_PILLARS } from '../data/samonideData';

export function CraftAndArchiveSection() {
  return (
    <section id="craft" className="scroll-mt-20 border-b border-[var(--line-hairline)] py-16 lg:py-20">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              <span className="font-jp font-semibold text-[var(--vermilion)]">三 · 匠心之道</span>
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
          </div>

          <div className="divide-y divide-[var(--line-hairline)] border-t border-[var(--line-hairline)] lg:col-span-8 lg:border-t-0">
            {CRAFT_PILLARS.map((pillar, idx) => (
              <motion.article
                key={pillar.index}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 gap-3.5 py-5 first:pt-0 sm:grid-cols-12"
              >
                <div className="flex items-baseline gap-3 sm:col-span-4">
                  <span className="font-jp text-lg font-semibold text-[var(--vermilion)]">
                    {pillar.kanji}
                  </span>
                  <div>
                    <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
                      {pillar.index}.
                    </span>
                    <h3 className="mt-0.5 font-display text-lg font-semibold text-[var(--ink-primary)]">
                      {pillar.title}
                    </h3>
                  </div>
                </div>
                <div className="sm:col-span-8">
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {pillar.summary}
                  </p>
                  <p className="mt-2.5 font-mono text-xs text-[var(--ink-muted)]">
                    {pillar.details.join(' · ')}
                  </p>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
