import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, ExternalLink, Github, X } from 'lucide-react';
import type { ProjectItem } from '../data/samonideData';
import { useDialogTrap } from '../utils/useDialogTrap';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useDialogTrap(containerRef, onClose);

  useEffect(() => {
    setCopied(false);
    setImgError(false);
  }, [project]);

  useEffect(
    () => () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  const handleCopySnippet = async () => {
    if (!project) return;
    try {
      await navigator.clipboard.writeText(project.snippetCode);
    } catch {
      return;
    }
    setCopied(true);
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 md:bg-black/75 md:backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            ref={containerRef}
            tabIndex={-1}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky header inside modal */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[var(--line-hairline)] bg-[var(--bg-elevated)]/95 px-6 py-4 backdrop-blur-sm">
              <div className="flex items-center gap-2.5 text-xs text-[var(--ink-muted)]">
                <span className="font-jp font-semibold text-[var(--vermilion)]">
                  {project.indexKanji}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{project.repoName}</span>
                <span aria-hidden="true">·</span>
                <span>{project.language}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{project.year}</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close project details"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[var(--line-hairline)] text-[var(--ink-primary)] transition-colors hover:border-[var(--vermilion)] hover:text-[var(--vermilion)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {project.imagePath && !imgError && (
              <div className="aspect-[21/9] w-full overflow-hidden border-b border-[var(--line-hairline)] bg-[var(--bg-surface)]">
                <img
                  src={project.imagePath}
                  alt={project.imageAlt ?? project.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-center"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <h2
                id="project-modal-title"
                className="font-display text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
              >
                {project.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
                {project.description}
              </p>

              <div className="mt-6 border-t border-[var(--line-hairline)] pt-6">
                <h3 className="text-xs font-semibold tracking-wide text-[var(--ink-muted)]">
                  Architecture & Design
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {project.architectureSummary}
                </p>
              </div>

              <div className="mt-6 border-t border-[var(--line-hairline)] pt-6">
                <h3 className="text-xs font-semibold tracking-wide text-[var(--ink-muted)]">
                  Key Engineering Capabilities
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {project.highlights.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span
                        className="mt-2 h-1 w-3 shrink-0 bg-[var(--vermilion)]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Copyable code block (high-contrast dark ink plate in both themes) */}
              <div className="mt-6 overflow-hidden rounded-xl border border-[var(--line-hairline)] bg-[var(--bg-code)] text-[#F4F1EA]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                  <span className="font-mono text-xs text-[#A8A49B]">{project.snippetLabel}</span>
                  <button
                    type="button"
                    onClick={handleCopySnippet}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-[#E4E0D8] transition-colors hover:bg-white/10"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#2DD4B5]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy snippet</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#ECE8E0]">
                  <code>{project.snippetCode}</code>
                </pre>
              </div>

              {/* Unboxed Stack Line + Action Links */}
              <div className="mt-6 flex flex-col gap-5 border-t border-[var(--line-hairline)] pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-[var(--ink-muted)]">
                  {project.stack.map((tech, idx) => (
                    <span key={tech} className="inline-flex items-center gap-2">
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{tech}</span>
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[var(--ink-primary)] px-4 py-2 text-xs font-semibold text-[var(--bg-canvas)] whitespace-nowrap transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                  >
                    <Github className="h-3.5 w-3.5" aria-hidden="true" />
                    View on GitHub
                  </a>

                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[var(--line-strong)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] whitespace-nowrap transition-colors hover:border-[var(--vermilion)] hover:text-[var(--vermilion)]"
                    >
                      Live preview
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
