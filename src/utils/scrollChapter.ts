export interface ChapterSectionMetric {
  id: string;
  top: number;
}

/**
 * Deterministically selects the active chapter for the vertical ScrollSpine
 * without skipping tall sections or losing track during rapid scrolling.
 */
export function resolveActiveChapter(
  sections: ChapterSectionMetric[],
  scrollY: number,
  viewportHeight: number,
  documentHeight: number,
): string {
  if (sections.length === 0) return 'top';

  // Always lock to the first chapter at the very top of the document
  if (scrollY <= 12) {
    return sections[0].id;
  }

  // Always lock to the final chapter once the user reaches the bottom of the page
  if (documentHeight > 0 && scrollY + viewportHeight >= documentHeight - 24) {
    return sections[sections.length - 1].id;
  }

  // Activation line sits comfortably below the sticky header (~32% down viewport, capped at 280px)
  const activationLine = scrollY + Math.min(Math.max(viewportHeight * 0.32, 120), 280);

  let activeId = sections[0].id;
  for (const section of sections) {
    if (section.top <= activationLine) {
      activeId = section.id;
    } else {
      break;
    }
  }

  return activeId;
}
