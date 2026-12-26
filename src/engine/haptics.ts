/**
 * Subtle native-feeling haptic feedback using navigator.vibrate.
 * Silently no-ops on iOS Safari where Vibration API is unsupported.
 */
function vibrate(pattern: number | number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported vibration errors
  }
}

export const haptics = {
  tap: () => vibrate(10),
  success: () => vibrate([18, 30, 18]),
  error: () => vibrate([40, 25, 40]),
  celebrate: () => vibrate([25, 40, 25, 40, 60]),
};
