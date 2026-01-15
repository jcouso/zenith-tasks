import { useCallback } from 'react';

type Politeness = 'polite' | 'assertive';

// Singleton live region element - created once and reused
let liveRegion: HTMLElement | null = null;
let clearTimeoutId: ReturnType<typeof setTimeout> | null = null;

/**
 * Creates or returns the singleton live region element for screen reader announcements.
 * Uses a visually hidden element that is still accessible to screen readers.
 */
function getOrCreateLiveRegion(): HTMLElement {
  if (typeof document === 'undefined') {
    // SSR guard - return a mock element
    return {
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      setAttribute: () => {},
      textContent: '',
    } as unknown as HTMLElement;
  }

  if (liveRegion && document.body.contains(liveRegion)) {
    return liveRegion;
  }

  // Create a new live region
  liveRegion = document.createElement('div');
  liveRegion.id = 'sr-announcements';
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.setAttribute('aria-atomic', 'true');
  liveRegion.setAttribute('role', 'status');

  // Visually hidden but accessible to screen readers
  Object.assign(liveRegion.style, {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: '0',
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
    border: '0',
  });

  document.body.appendChild(liveRegion);
  return liveRegion;
}

/**
 * Announces a message to screen readers.
 * @param message - The message to announce
 * @param politeness - 'polite' (default) waits for idle, 'assertive' interrupts
 */
function announce(message: string, politeness: Politeness = 'polite'): void {
  const region = getOrCreateLiveRegion();

  // Clear any pending timeout
  if (clearTimeoutId !== null) {
    clearTimeout(clearTimeoutId);
    clearTimeoutId = null;
  }

  // Update politeness level if needed
  region.setAttribute('aria-live', politeness);
  region.setAttribute('role', politeness === 'assertive' ? 'alert' : 'status');

  // Clear first to ensure announcement is made even if same message
  region.textContent = '';

  // Use requestAnimationFrame to ensure the clear is processed
  requestAnimationFrame(() => {
    region.textContent = message;

    // Clear after a delay to avoid accumulating old announcements
    clearTimeoutId = setTimeout(() => {
      region.textContent = '';
      clearTimeoutId = null;
    }, 1000);
  });
}

/**
 * Hook for announcing messages to screen readers.
 * Uses a shared singleton live region for all announcements.
 *
 * @example
 * ```tsx
 * const { announce } = useAnnounce();
 * announce('Item deleted', 'assertive');
 * ```
 */
export function useAnnounce() {
  const announceCallback = useCallback((message: string, politeness: Politeness = 'polite') => {
    announce(message, politeness);
  }, []);

  return { announce: announceCallback };
}

// Export for testing purposes
export { getOrCreateLiveRegion, announce };
