import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Check, Copy, Send } from 'lucide-react';
import { KANJI_LINKS, PROFILE } from '../data/samonideData';
import {
  buildContactSubmission,
  validateContactDraft,
  type ContactDraft,
} from '../utils/portfolioLogic';
import { HankoSeal } from './HankoSeal';
import { ZenBrushRule, ZenSectionBackdrop } from './ZenSectionBackdrop';

export function ConnectSection() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ContactDraft>({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof ContactDraft, string>>>({});
  const [sending, setSending] = useState(false);
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState(false);
  // No-JS fallback only: native POST redirects via _next. With JS, the
  // AJAX endpoint below submits without leaving the page.
  const nextUrl = `${typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://samonide.com'}#connect`;
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }
    setCopiedId(label);
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopiedId(null), 1600);
  };

  // Validate, then submit via FormSubmit's AJAX endpoint so the visitor
  // stays on this page (the classic endpoint redirects to a "Thanks!"
  // page). The form's action/method remain as a no-JS fallback.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const validation = validateContactDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setSubmitError(false);
    setSending(true);
    const honeyField = event.currentTarget.elements.namedItem('_honey');
    const honeypotValue = honeyField instanceof HTMLInputElement ? honeyField.value : '';
    try {
      const response = await fetch(`https://formsubmit.co/ajax/${PROFILE.email}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(buildContactSubmission(draft, honeypotValue)),
      });
      if (!response.ok) throw new Error(`FormSubmit responded ${response.status}`);
      setSentEmail(draft.email.trim());
      setDraft({ name: '', email: '', message: '' });
    } catch {
      setSubmitError(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      id="connect"
      className="relative scroll-mt-20 overflow-hidden py-16 pb-24 lg:py-20 washi-texture"
    >
      <ZenSectionBackdrop kanji="縁" />
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Silk-Curtain Kanji Link Directory honoring samonide.com */}
          <div className="lg:col-span-6">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              <span className="font-jp font-semibold text-[var(--vermilion)]">四 · 縁・連絡先</span>
              <span className="mx-2" aria-hidden="true">·</span>
              Connect · {PROFILE.domain}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Find me across the network.
            </h2>
            <p className="mt-3 max-w-[50ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
              Direct channels carried over from samonide.com — open to systems tooling, open-source
              collaboration, and engineering roles.
            </p>
            <ZenBrushRule className="mt-5" />

            <nav
              aria-label="External social profiles"
              className="mt-6 divide-y divide-[var(--line-hairline)] border-y border-[var(--line-hairline)]"
            >
              {KANJI_LINKS.map((item, idx) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.42, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  className="group relative flex items-center justify-between gap-4 overflow-hidden px-2 py-4 transition-colors"
                >
                  {/* Sliding silk vermilion ink-wash hover sweep */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-[var(--vermilion-soft)] transition-transform duration-300 ease-out group-hover:translate-x-0"
                  />

                  <a
                    href={item.href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noopener noreferrer' : undefined}
                    className="relative z-10 flex min-h-[40px] flex-1 items-center gap-4 text-left"
                  >
                    <span className="font-jp w-6 text-base font-semibold text-[var(--vermilion)] transition-transform duration-200 group-hover:translate-x-1">
                      {item.kanji}
                    </span>
                    <span className="font-display text-base font-semibold text-[var(--ink-primary)] transition-colors group-hover:text-[var(--vermilion)]">
                      {item.label}
                    </span>
                    <span className="hidden font-mono text-xs text-[var(--ink-muted)] sm:inline">
                      {item.handle}
                    </span>
                  </a>

                  <div className="relative z-10 flex items-center gap-2 shrink-0">
                    {item.copyValue && (
                      <button
                        type="button"
                        onClick={() => handleCopy(item.label, item.copyValue!)}
                        aria-label={`Copy ${item.label} address ${item.copyValue}`}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--line-hairline)] bg-[var(--bg-elevated)] px-2.5 text-xs font-mono text-[var(--ink-secondary)] transition-colors hover:border-[var(--vermilion)] hover:text-[var(--ink-primary)]"
                      >
                        {copiedId === item.label ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[var(--vermilion)]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}

                    <a
                      href={item.href}
                      target={item.external ? '_blank' : undefined}
                      rel={item.external ? 'noopener noreferrer' : undefined}
                      aria-label={`Visit ${item.label}`}
                      className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--ink-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 hover:text-[var(--vermilion)]"
                    >
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </motion.div>
              ))}
            </nav>
          </div>

          {/* Right Column: Validated Direct Note Form */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="rounded-2xl border border-[var(--line-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    Send a direct note
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                    Have a project, collaboration idea, or engineering inquiry? Leave a note here or
                    email{' '}
                    <a
                      href={`mailto:${PROFILE.email}`}
                      className="font-mono text-xs text-[var(--ink-primary)] underline decoration-[var(--vermilion)] underline-offset-4"
                    >
                      {PROFILE.email}
                    </a>
                    .
                  </p>
                </div>
                <HankoSeal characters={['信', '印']} size="sm" label="Restamp message seal" />
              </div>

              <form
                action={`https://formsubmit.co/${PROFILE.email}`}
                method="POST"
                onSubmit={handleSubmit}
                noValidate
                className="mt-6 space-y-4"
              >
                <input type="hidden" name="_subject" value="New note from samonide.com" />
                <input type="hidden" name="_template" value="table" />
                <input type="hidden" name="_captcha" value="false" />
                <input type="hidden" name="_next" value={nextUrl} />
                <input
                  type="text"
                  name="_honey"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  style={{ display: 'none' }}
                />
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Your name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    value={draft.name}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, name: e.target.value }));
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      if (sentEmail) setSentEmail(null);
                    }}
                    placeholder="Sajid / Alex"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:border-[var(--vermilion)] focus:outline-none"
                  />
                  {errors.name && (
                    <p role="alert" className="mt-1.5 text-xs text-[var(--vermilion)]">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Email address
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    value={draft.email}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, email: e.target.value }));
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      if (sentEmail) setSentEmail(null);
                    }}
                    placeholder="you@domain.com"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:border-[var(--vermilion)] focus:outline-none"
                  />
                  {errors.email && (
                    <p role="alert" className="mt-1.5 text-xs text-[var(--vermilion)]">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    value={draft.message}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, message: e.target.value }));
                      if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                      if (sentEmail) setSentEmail(null);
                    }}
                    placeholder="Tell me what you're building or working on..."
                    className="mt-1.5 w-full resize-y rounded-lg border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:border-[var(--vermilion)] focus:outline-none"
                  />
                  {errors.message && (
                    <p role="alert" className="mt-1.5 text-xs text-[var(--vermilion)]">
                      {errors.message}
                    </p>
                  )}
                </div>

                <motion.button
                  type="submit"
                  disabled={sending}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {sending ? 'Sending…' : 'Send message'}
                </motion.button>
              </form>

              {sentEmail && (
                <p
                  role="status"
                  data-testid="contact-sent"
                  className="mt-4 text-sm font-medium text-[var(--vermilion)]"
                >
                  Message sent — thank you. I'll reply to {sentEmail}.
                </p>
              )}
              {submitError && (
                <p role="alert" className="mt-4 text-sm text-[var(--vermilion)]">
                  Couldn't send just now. Please email me directly at{' '}
                  <a href={`mailto:${PROFILE.email}`} className="underline underline-offset-4">
                    {PROFILE.email}
                  </a>
                  .
                </p>
              )}
            </div>
          </motion.div>
        </div>

        {/* Quiet Editorial Footer */}
        <footer className="mt-20 flex flex-col items-start justify-between gap-4 border-t border-[var(--line-hairline)] pt-8 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-display font-semibold tracking-[0.16em] text-[var(--ink-primary)]">
              {PROFILE.brand}
            </span>
            <span aria-hidden="true">·</span>
            <span>© 2026 {PROFILE.fullName} — Somewhere in the void</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-jp font-semibold text-[var(--vermilion)]">{PROFILE.mottoJp}</span>
            <a href="#top" className="transition-colors hover:text-[var(--ink-primary)]">
              Back to top
            </a>
          </div>
        </footer>
      </div>
    </section>
  );
}
