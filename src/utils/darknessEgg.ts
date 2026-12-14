/**
 * "闇に沈む" (Sinking into the darkness) easter egg helpers.
 * Triple-clicking the hero motto plunges the page into darkness lit only by a
 * cursor-following paper lantern.
 */

export const DARKNESS_TAP_WINDOW_MS = 900;
export const DARKNESS_TAPS_REQUIRED = 3;

/**
 * Records a tap and reports whether enough taps landed inside the time window.
 * Returns the pruned tap history (reset to empty once triggered).
 */
export function registerTap(
  taps: readonly number[],
  now: number,
  windowMs = DARKNESS_TAP_WINDOW_MS,
  required = DARKNESS_TAPS_REQUIRED,
): { taps: number[]; triggered: boolean } {
  const recent = [...taps.filter((t) => now - t <= windowMs), now];
  if (recent.length >= required) {
    return { taps: [], triggered: true };
  }
  return { taps: recent, triggered: false };
}

/** CSS background for the darkness veil with a warm lantern hole at (x, y). */
export function lanternMask(x: number, y: number, radius: number): string {
  const px = Math.round(x);
  const py = Math.round(y);
  const r = Math.max(40, Math.round(radius));
  return (
    `radial-gradient(circle ${r}px at ${px}px ${py}px, ` +
    'rgba(255, 190, 110, 0.07) 0%, rgba(0, 0, 0, 0) 38%, ' +
    'rgba(3, 4, 6, 0.82) 78%, rgba(3, 4, 6, 0.97) 100%)'
  );
}
