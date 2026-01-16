/**
 * Development-only utility for monitoring drag performance.
 *
 * Measures frame timing during drag operations to detect performance issues.
 * This utility is excluded from production builds via dead code elimination
 * when `import.meta.env.DEV` is false.
 *
 * Usage:
 * ```ts
 * const perfMonitor = createDragPerfMonitor();
 * // Start monitoring when drag begins
 * perfMonitor.start();
 * // Stop monitoring when drag ends
 * perfMonitor.stop();
 * ```
 */
export function createDragPerfMonitor() {
  if (!import.meta.env.DEV) {
    // Return no-op functions for production
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    const noop = () => {};
    return { start: noop, stop: noop };
  }

  let rafId: number | null = null;
  let lastTime = 0;
  let frameCount = 0;
  let slowFrameCount = 0;

  const measureFrame = () => {
    const now = performance.now();
    if (lastTime) {
      const delta = now - lastTime;
      // More than ~50fps (20ms per frame) indicates a slow frame
      if (delta > 20) {
        slowFrameCount++;
        console.warn(`[DnD Perf] Slow frame: ${delta.toFixed(1)}ms`);
      }
    }
    lastTime = now;
    frameCount++;
    rafId = requestAnimationFrame(measureFrame);
  };

  return {
    start: () => {
      lastTime = 0;
      frameCount = 0;
      slowFrameCount = 0;
      rafId = requestAnimationFrame(measureFrame);
      console.log('[DnD Perf] Started monitoring drag performance');
    },
    stop: () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (frameCount > 0) {
        const slowFramePercentage = ((slowFrameCount / frameCount) * 100).toFixed(1);
        console.log(
          `[DnD Perf] Stopped. Frames: ${String(frameCount)}, Slow: ${String(slowFrameCount)} (${slowFramePercentage}%)`
        );
      }
    },
  };
}
