import type { ArchiveRepo, ProjectCategory, ProjectItem } from '../data/samonideData';

export interface TypingMetrics {
  wpm: number;
  accuracy: number;
  correctChars: number;
  errorChars: number;
  progressPercent: number;
}

export interface ContactDraft {
  name: string;
  email: string;
  message: string;
}

export interface ContactValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ContactDraft, string>>;
}

export function filterProjects(
  projects: ProjectItem[],
  category: ProjectCategory,
  query = '',
): ProjectItem[] {
  const q = query.trim().toLowerCase();
  return projects.filter((project) => {
    const matchesCategory = category === 'All' || project.category === category;
    if (!matchesCategory) return false;
    if (!q) return true;
    const haystack = [
      project.title,
      project.repoName,
      project.tagline,
      project.language,
      ...project.stack,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function filterArchiveRepos(
  repos: ArchiveRepo[],
  language: string,
  query: string,
): ArchiveRepo[] {
  const q = query.trim().toLowerCase();
  return repos.filter((repo) => {
    const matchesLang = language === 'All' || repo.language.toLowerCase() === language.toLowerCase();
    if (!matchesLang) return false;
    if (!q) return true;
    return (
      repo.name.toLowerCase().includes(q) ||
      repo.description.toLowerCase().includes(q) ||
      repo.language.toLowerCase().includes(q)
    );
  });
}

export function computeTypingMetrics(
  target: string,
  typed: string,
  elapsedSeconds: number,
): TypingMetrics {
  let correctChars = 0;
  let errorChars = 0;

  for (let i = 0; i < typed.length; i++) {
    if (i < target.length && typed[i] === target[i]) {
      correctChars++;
    } else {
      errorChars++;
    }
  }

  const minutes = Math.max(elapsedSeconds, 1) / 60;
  const wpm = typed.length === 0 ? 0 : Math.round(correctChars / 5 / minutes);
  const accuracy =
    typed.length === 0 ? 100 : Math.round((correctChars / typed.length) * 100);
  const progressPercent =
    target.length === 0
      ? 0
      : Math.min(100, Math.round((Math.min(typed.length, target.length) / target.length) * 100));

  return {
    wpm,
    accuracy,
    correctChars,
    errorChars,
    progressPercent,
  };
}

export function validateContactDraft(draft: ContactDraft): ContactValidationResult {
  const errors: Partial<Record<keyof ContactDraft, string>> = {};
  const name = draft.name.trim();
  const email = draft.email.trim();
  const message = draft.message.trim();

  if (name.length < 2) {
    errors.name = 'Enter your name (at least 2 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (message.length < 10) {
    errors.message = 'Add a short note (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Next highlighted index for the command palette, or null when the key is
 * not a navigation key. Enter clamps the active index into range.
 */
export function paletteIndexAfterKey(
  key: string,
  activeIndex: number,
  itemCount: number,
): number | null {
  if (itemCount <= 0) return null;
  switch (key) {
    case 'ArrowDown':
      return (activeIndex + 1) % itemCount;
    case 'ArrowUp':
      return (activeIndex - 1 + itemCount) % itemCount;
    case 'Enter':
      return Math.min(Math.max(activeIndex, 0), itemCount - 1);
    default:
      return null;
  }
}

/** JSON payload sent to FormSubmit's AJAX endpoint for a contact draft. */
export function buildContactSubmission(draft: ContactDraft, honeypotValue: string) {
  return {
    name: draft.name.trim(),
    email: draft.email.trim(),
    message: draft.message.trim(),
    _subject: 'New note from samonide.com',
    _template: 'table',
    _captcha: 'false',
    _honey: honeypotValue,
  };
}

export type VimCommandAction =
  | { type: 'theme'; value: 'light' | 'dark' }
  | { type: 'sound'; value: 'toggle' }
  | { type: 'navigate'; target: 'top' | 'work' | 'lab' | 'craft' | 'connect' }
  | { type: 'lab'; tab: 'zenith' | 'timesense' | 'typing' }
  | { type: 'reset-accent' };

/**
 * Parses Neovim-style ex commands typed into the command palette (e.g. ":dark", ":work", ":zenith").
 */
export function parseVimCommand(raw: string): VimCommandAction | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed.startsWith(':')) return null;
  const cmd = trimmed.slice(1).trim();
  switch (cmd) {
    case 'dark':
    case 'sumi':
    case 'night':
      return { type: 'theme', value: 'dark' };
    case 'light':
    case 'washi':
    case 'day':
      return { type: 'theme', value: 'light' };
    case 'sound':
    case 'chime':
    case 'mute':
      return { type: 'sound', value: 'toggle' };
    case 'top':
    case 'home':
      return { type: 'navigate', target: 'top' };
    case 'work':
    case 'projects':
      return { type: 'navigate', target: 'work' };
    case 'lab':
      return { type: 'navigate', target: 'lab' };
    case 'craft':
    case 'dotfiles':
      return { type: 'navigate', target: 'craft' };
    case 'connect':
    case 'contact':
      return { type: 'navigate', target: 'connect' };
    case 'zenith':
      return { type: 'lab', tab: 'zenith' };
    case 'timesense':
      return { type: 'lab', tab: 'timesense' };
    case 'typing':
    case 'wpm':
      return { type: 'lab', tab: 'typing' };
    case 'reset':
    case 'rokusho':
      return { type: 'reset-accent' };
    default:
      return null;
  }
}

/**
 * Detects the hidden "cyberpunk" override trigger in the Typing Speed sandbox.
 */
export function isCyberpunkTrigger(raw: string): boolean {
  return raw.trim().toLowerCase() === 'cyberpunk';
}

/**
 * Toggles a Zenith variant as the active site color scheme.
 * Re-clicking the currently active variant restores the default primary Rokushō scheme.
 */
export function toggleZenithSiteScheme(currentSchemeId: string, clickedVariantId: string): string {
  return currentSchemeId === clickedVariantId ? 'rokusho' : clickedVariantId;
}

/**
 * Returns a high-contrast foreground color (#071311 or #F7FAF9) for a given hex accent
 * using WCAG relative luminance so live theme previews never lose text legibility.
 */
export function computeAccentInk(hex: string): '#071311' | '#F7FAF9' {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return '#F7FAF9';
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum > 0.34 ? '#071311' : '#F7FAF9';
}

