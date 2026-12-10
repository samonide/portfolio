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
