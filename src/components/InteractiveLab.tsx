import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ZENITH_VARIANTS, type ZenithVariant } from '../data/samonideData';
import { TimesenseSandbox } from './lab/TimesenseSandbox';
import { ZenithStudioSandbox } from './lab/ZenithStudioSandbox';
import { TypingSpeedSandbox } from './lab/TypingSpeedSandbox';

export type LabTab = 'timesense' | 'zenith' | 'typing';

interface InteractiveLabProps {
  activeTab: LabTab;
  onTabChange: (tab: LabTab) => void;
}

export function InteractiveLab({ activeTab, onTabChange }: InteractiveLabProps) {
  const [selectedZenithVariant, setSelectedZenithVariant] = useState<ZenithVariant>(
    ZENITH_VARIANTS[0],
  );
  const tabs: { id: LabTab; label: string }[] = [
    { id: 'zenith', label: 'Zenith Studio' },
    { id: 'timesense', label: 'Timesense.nvim' },
    { id: 'typing', label: 'Typing Speed' },
  ];

  return (
    <section
      id="lab"
      className="scroll-mt-20 border-b border-[var(--line-hairline)] bg-[var(--bg-surface)]/45 py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              <span className="font-jp font-semibold text-[var(--vermilion)]">二 · 技藝工坊</span>
              <span className="mx-2" aria-hidden="true">·</span>
              Interactive Lab
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Try the instruments live in your browser.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Interactive lab modules"
            className="flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-[var(--line-hairline)] bg-[var(--bg-elevated)] p-1 sm:w-auto sm:flex-wrap"
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => onTabChange(tab.id)}
                  className={`relative min-h-[40px] cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 sm:min-h-0 ${
                    selected
                      ? 'text-[var(--bg-canvas)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="lab-active-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute inset-0 rounded-md bg-[var(--ink-primary)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--line-hairline)] bg-[var(--bg-elevated)] p-4 sm:mt-8 sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'timesense' && (
                <TimesenseSandbox
                  variant={selectedZenithVariant}
                  onSelectVariant={setSelectedZenithVariant}
                />
              )}
              {activeTab === 'zenith' && (
                <ZenithStudioSandbox
                  selectedVariant={selectedZenithVariant}
                  onSelectVariant={setSelectedZenithVariant}
                />
              )}
              {activeTab === 'typing' && <TypingSpeedSandbox />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
