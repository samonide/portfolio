import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowDownRight, Command, Terminal } from 'lucide-react';
import { PROFILE } from '../data/samonideData';
import type { KoiSchemeId } from '../utils/sumiArtworkEngine';
import { useGitHubMetrics } from '../utils/githubStats';
import { registerTap } from '../utils/darknessEgg';
import { HankoSeal } from './HankoSeal';
import { LivingSumiArtwork } from './LivingSumiArtwork';
import { SumiCanvas } from './SumiCanvas';

interface HeroSectionProps {
  theme: 'light' | 'dark';
  matrixMode: boolean;
  accentHex: string | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectKoiScheme: (schemeId: KoiSchemeId, origin: { x: number; y: number }) => void;
  onOpenCommandPalette: () => void;
  onSinkIntoDarkness: () => void;
}

const HEADLINE_LINES = [
  'Code in stillness.',
  'Tools built',
  'for speed.',
];

const MARQUEE_ITEMS = [
  { jp: '清掃', en: 'Cyber janitor' },
  { jp: '都市', en: 'GitTerra 3D' },
  { jp: '地図', en: 'Noksha' },
  { jp: '作品', en: 'runner.nvim' },
  { jp: '解析', en: 'timesense.nvim' },
  { jp: '映像', en: 'vyn CLI' },
  { jp: '色彩', en: 'Zenith colorscheme' },
  { jp: '環境', en: 'Arch & Niri Linux' },
];

export function HeroSection({
  theme,
  matrixMode,
  accentHex,
  soundEnabled,
  onToggleSound,
  onSelectKoiScheme,
  onOpenCommandPalette,
  onSinkIntoDarkness,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mottoTapsRef = useRef<number[]>([]);
  const handleMottoTap = () => {
    const next = registerTap(mottoTapsRef.current, Date.now());
    mottoTapsRef.current = next.taps;
    if (next.triggered) onSinkIntoDarkness();
  };
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const artworkParallaxY = useTransform(scrollYProgress, [0, 1], [0, 26]);
  const metrics = useGitHubMetrics();
  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative overflow-hidden border-b border-[var(--line-hairline)] washi-texture"
    >
      <SumiCanvas theme={theme} matrixMode={matrixMode} accentHex={accentHex} />

      <div className="relative z-10 mx-auto max-w-[1200px] px-5 pt-5 pb-8 sm:px-8 sm:pt-6 lg:pt-12 lg:pb-14">
        {/* Top Identity Strip */}
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-[var(--line-hairline)] pb-3.5 sm:mb-7 sm:pb-4">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--ink-primary)]">{PROFILE.fullName}</span>
            <span aria-hidden="true">·</span>
            <span>{PROFILE.location}</span>
            <span aria-hidden="true">·</span>
            {/* Easter egg: triple-click the motto to literally sink into the darkness */}
            <span
              onClick={handleMottoTap}
              className="font-jp font-semibold text-[var(--accent)] select-none"
            >
              {PROFILE.mottoCalligraphy}
            </span>
          </div>

          <div className="shrink-0 sm:hidden">
            <HankoSeal
              characters={['墨', '印']}
              size="sm"
              soundEnabled={soundEnabled}
              label="Samonide craftsman mineral seal"
            />
          </div>
        </div>

        {/* Split-Screen Editorial Hero */}
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Typographic Column */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex items-start gap-4 sm:gap-5">
                <div className="hidden pt-2 sm:block">
                  <HankoSeal
                    characters={['墨', '印']}
                    cycleable
                    soundEnabled={soundEnabled}
                    label="Cycle Samonide craftsman mineral seal"
                  />
                </div>

                <h1 className="font-display text-[clamp(2.35rem,4.4vw,4.1rem)] font-bold leading-[1.04] tracking-[-0.03em] text-[var(--ink-primary)]">
                  {HEADLINE_LINES.map((line, idx) => (
                    <span key={line} className="block overflow-hidden pb-1">
                      <motion.span
                        initial={{ y: '105%', opacity: 0 }}
                        animate={{ y: '0%', opacity: 1 }}
                        transition={{
                          duration: 0.65,
                          delay: 0.06 + idx * 0.1,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="block"
                      >
                        {line}
                      </motion.span>
                    </span>
                  ))}
                </h1>
              </div>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
                className="mt-6 max-w-[46ch] text-base leading-relaxed text-[var(--ink-secondary)] sm:text-[17px]"
              >
                Certified cyber janitor — sweeping bloated configs, arguing with Arch Linux at
                3 a.m., and shipping tiny Neovim plugins nobody asked for.
              </motion.p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.46, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5"
            >
              <motion.a
                href="#work"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-md bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-ink)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--accent-hover)] sm:w-auto"
              >
                Explore selected work
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </motion.a>

              <motion.a
                href="#lab"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-medium text-[var(--ink-primary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[var(--accent)] sm:w-auto"
              >
                <Terminal className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                Open interactive lab
              </motion.a>

              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="hidden min-h-[44px] cursor-pointer items-center gap-2 px-3 py-2 text-xs font-mono text-[var(--ink-muted)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--ink-primary)] sm:inline-flex"
                aria-label="Open quick command palette"
              >
                <Command className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quick jump</span>
                <kbd className="rounded border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] text-[var(--ink-secondary)]">
                  ⌘K
                </kbd>
                <kbd className="rounded border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] text-[var(--ink-secondary)]">
                  :
                </kbd>
              </button>
            </motion.div>
          </div>

          {/* Right Interactive Generative Sumi-e Living Ink Sanctuary */}
          <motion.div
            style={{ y: artworkParallaxY }}
            className="flex flex-col will-change-transform lg:col-span-5"
          >
            <LivingSumiArtwork
              theme={theme}
              matrixMode={matrixMode}
              accentHex={accentHex}
              soundEnabled={soundEnabled}
              onToggleSound={onToggleSound}
              onSelectKoiScheme={onSelectKoiScheme}
            />
          </motion.div>
        </div>

        {/* Animated Full-Width Quantitative Strip Below Hero Split */}
        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[var(--line-hairline)] pt-6 sm:mt-12 sm:gap-8 sm:pt-8 lg:grid-cols-4">
          {metrics.map((metric, idx) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.48, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="py-1.5 pr-2 sm:py-2 sm:pr-4"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="font-jp text-sm font-semibold text-[var(--accent)]">
                  {metric.kanji}
                </span>
                <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-[var(--ink-primary)] sm:text-3xl">
                  {metric.value}
                </p>
              </div>
              <p className="mt-1 text-xs leading-snug text-[var(--ink-muted)]">{metric.label}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Bilingual Japanese/English Editorial Marquee Divider */}
      <div
        aria-hidden="true"
        className="overflow-hidden border-t border-[var(--line-hairline)] bg-[var(--bg-surface)] py-3 md:py-3.5"
      >
        <div className="animate-marquee">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              className="flex items-center gap-8 pr-8 text-xs font-medium text-[var(--ink-secondary)]"
            >
              {MARQUEE_ITEMS.map((item) => (
                <span
                  key={`${dup}-${item.en}`}
                  className="flex items-center gap-3 whitespace-nowrap"
                >
                  <span className="font-jp font-semibold text-[var(--accent)]">{item.jp}</span>
                  <span>{item.en}</span>
                  <span className="ml-5 text-[var(--line-strong)]">/</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
