export interface ZenChapter {
  id: 'top' | 'work' | 'lab' | 'craft' | 'connect';
  kanji: string;
  index: string;
  label: string;
}

export const ZEN_CHAPTERS: readonly ZenChapter[] = [
  { id: 'top', kanji: '序', index: '01', label: 'Intro' },
  { id: 'work', kanji: '作', index: '02', label: 'Work' },
  { id: 'lab', kanji: '技', index: '03', label: 'Lab' },
  { id: 'craft', kanji: '道', index: '04', label: 'Craft' },
  { id: 'connect', kanji: '縁', index: '05', label: 'Connect' },
] as const;

export function getZenChapterMeta(id: string): ZenChapter {
  return ZEN_CHAPTERS.find((chapter) => chapter.id === id) ?? ZEN_CHAPTERS[0];
}

export interface MobileParallaxMetrics {
  heroImageY: number;
  watermarkY: number;
  progress: number;
}

export function computeMobileParallax(
  scrollY: number,
  viewportHeight: number,
): MobileParallaxMetrics {
  const safeHeight = Math.max(viewportHeight, 1);
  const progress = Math.max(0, Math.min(1, scrollY / safeHeight));
  return {
    heroImageY: Math.round(progress * 26 * 10) / 10,
    watermarkY: Math.round((progress - 0.5) * 44 * 10) / 10,
    progress,
  };
}

/**
 * Desktop applies live global site accent overrides when selecting a Zenith palette.
 * Mobile keeps the tranquil Zen base palette intact and scopes Zenith variants to the live code preview.
 */
export function shouldApplySiteAccentOnVariantSelect(isMobile: boolean): boolean {
  return !isMobile;
}
