import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import {
  PROJECTS,
  ZENITH_VARIANTS,
  type ProjectCategory,
  type ProjectItem,
} from '../data/samonideData';
import { filterProjects } from '../utils/portfolioLogic';
import { TiltCard } from './TiltCard';
import { ZenBrushRule, ZenSectionBackdrop } from './ZenSectionBackdrop';

interface WorkSectionProps {
  onSelectProject: (project: ProjectItem) => void;
}

const CATEGORIES: ProjectCategory[] = ['All', 'Neovim & CLI', '3D & Web', 'Color & UI'];

function ProjectVisualPreview({ project }: { project: ProjectItem }) {
  const [imgError, setImgError] = useState(false);

  if (project.visualKind === 'photo' && project.imagePath && !imgError) {
    return (
      <img
        src={project.imagePath}
        alt={project.imageAlt ?? project.title}
        width={600}
        height={338}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.06]"
      />
    );
  }

  if (project.visualKind === 'zenith') {
    return (
      <div className="flex h-full w-full flex-col justify-between bg-[#14141A] p-4 text-[#F4F1EA]">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#9E9AA8]">
          <span>TheSamonide.zenith-theme</span>
          <span>8 Variants</span>
        </div>
        <div className="my-2 grid grid-cols-4 gap-1.5">
          {ZENITH_VARIANTS.map((variant) => (
            <div
              key={variant.id}
              className="flex flex-col justify-between rounded-md border p-1.5 transition-transform duration-200 group-hover:-translate-y-0.5"
              style={{
                backgroundColor: variant.bg,
                borderColor: variant.border,
              }}
            >
              <div className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: variant.keyword }} />
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: variant.func }} />
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: variant.string }} />
              </div>
              <span
                className="mt-1.5 font-mono text-[10px] font-medium"
                style={{ color: variant.fg }}
              >
                {variant.name}
              </span>
            </div>
          ))}
        </div>
        <div className="truncate text-[11px] font-mono text-[#8E8A98]">
          Dusk · Dawn · Aurora · Rosé · Ocean · Forest · Midnight · Zen
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#131316] p-4 font-mono text-xs text-[#F4F1EA]">
      <div className="flex items-center justify-between border-b border-white/10 pb-2 text-[11px] text-[#9A968E]">
        <span>runner.nvim · floating terminal</span>
        <span className="text-[#2DD4B5]">g++ -O2</span>
      </div>
      <div className="my-1.5 space-y-1 text-[11.5px] leading-relaxed">
        <p className="text-[#9E9A92]">$ runner execute solution.cpp &lt; input.txt</p>
        <p className="text-[#F1F5F4] transition-colors duration-200 group-hover:text-[#52E4C9]">[1/3] sample_01.in   4ms   passed</p>
        <p className="text-[#F1F5F4] transition-colors duration-300 group-hover:text-[#52E4C9]">[2/3] sample_02.in   6ms   passed</p>
        <p className="text-[#F1F5F4] transition-colors duration-500 group-hover:text-[#52E4C9]">[3/3] edge_max.in   11ms   passed</p>
      </div>
      <div className="flex items-center justify-between text-[11px] text-[#8A867E]">
        <span>25+ languages · auto-cleanup buffer</span>
        <span className="tabular-nums text-[#2DD4B5]/90">0 errors</span>
      </div>
    </div>
  );
}

export function WorkSection({ onSelectProject }: WorkSectionProps) {
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const visibleProjects = filterProjects(PROJECTS, activeCategory);

  return (
    <section
      id="work"
      className="relative scroll-mt-20 overflow-hidden border-b border-[var(--line-hairline)] py-16 lg:py-20"
    >
      <ZenSectionBackdrop kanji="作" />
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              <span className="font-jp font-semibold text-[var(--vermilion)]">一 · 作品選集</span>
              <span className="mx-2" aria-hidden="true">·</span>
              Selected Work
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Featured open-source tools.
            </h2>
          </div>

          {/* Animated Shared-Element Filter Segmented Control */}
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-[var(--line-hairline)] bg-[var(--bg-surface)] p-1"
          >
            {CATEGORIES.map((category) => {
              const selected = activeCategory === category;
              return (
                <button
                  key={category}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveCategory(category)}
                  className={`relative min-h-[40px] cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 sm:min-h-0 ${
                    selected
                      ? 'text-[var(--bg-canvas)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="work-filter-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-[var(--ink-primary)]"
                    />
                  )}
                  <span className="relative z-10">{category}</span>
                </button>
              );
            })}
          </div>
        </div>

        <ZenBrushRule className="mt-5" />

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
          <p className="tabular-nums">
            Showing {visibleProjects.length} of {PROJECTS.length} curated projects — select any card
            for architecture & code.
          </p>
          <a
            href="https://github.com/samonide?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--ink-primary)] transition-colors hover:text-[var(--vermilion)]"
          >
            <span>All repositories on GitHub</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        {/* Compact 3x2 3D Tilt Grid */}
        <motion.div
          layout
          data-testid="projects-bento-grid"
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {visibleProjects.map((project, index) => (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex"
              >
                <TiltCard
                  onClick={() => onSelectProject(project)}
                  ariaLabel={`Inspect ${project.title} case study`}
                  className="group flex w-full cursor-pointer flex-col overflow-hidden rounded-xl border border-[var(--line-hairline)] bg-[var(--bg-elevated)] text-left transition-[border-color,transform] duration-200 active:scale-[0.985] hover:border-[var(--vermilion)]/60"
                >
                  {/* Compact Visual Container */}
                  <div className="relative h-[175px] w-full overflow-hidden border-b border-[var(--line-hairline)] sm:h-[188px]">
                    <ProjectVisualPreview project={project} />
                    {project.visualKind === 'photo' && (
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                    )}
                  </div>

                  {/* Compact Unboxed Metadata + Clean Editorial Copy */}
                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
                        <div className="flex items-center gap-2 truncate">
                          <span className="font-jp font-semibold text-[var(--vermilion)]">
                            {project.indexKanji}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{project.language}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{project.year}</span>
                        </div>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--vermilion)]"
                          aria-hidden="true"
                        />
                      </div>

                      <h3 className="mt-2 font-display text-lg font-bold tracking-tight text-[var(--ink-primary)] sm:text-xl">
                        {project.title}
                      </h3>

                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {project.tagline}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-mono text-[var(--ink-muted)]">
                      {project.stack.slice(0, 3).map((tech, idx) => (
                        <span key={tech} className="inline-flex items-center gap-2">
                          {idx > 0 && <span aria-hidden="true">/</span>}
                          <span>{tech}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
