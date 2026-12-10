import { useEffect, useRef, type RefObject } from 'react';

/**
 * Where Tab should wrap focus inside a dialog, or null to let the browser
 * move focus naturally. activeIndex is -1 when focus is outside the list.
 */
export function resolveTrapIndex(
  activeIndex: number,
  shiftKey: boolean,
  count: number,
): number | null {
  if (count <= 0) return null;
  if (activeIndex < 0) return shiftKey ? count - 1 : 0;
  if (!shiftKey && activeIndex >= count - 1) return 0;
  if (shiftKey && activeIndex <= 0) return count - 1;
  return null;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), ' +
  'select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Makes a mounted dialog behave like a modal: locks body scroll, traps Tab
 * inside the container, closes on Escape, and restores focus on unmount.
 * Mount this only while the dialog is open (conditional render).
 */
export function useDialogTrap<T extends HTMLElement>(
  containerRef: RefObject<T | null>,
  onClose: () => void,
): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusables = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
      );

    (focusables()[0] ?? container).focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const activeIndex = items.indexOf(document.activeElement as HTMLElement);
      const next = resolveTrapIndex(activeIndex, event.shiftKey, items.length);
      if (next !== null) {
        event.preventDefault();
        items[next].focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
    // Mount-once semantics: dialog components render only while open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
