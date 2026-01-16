import '@testing-library/jest-dom';
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';
import { vi } from 'vitest';

// ResizeObserver mock for react-virtualized-auto-sizer (jsdom doesn't support it)
// This mock triggers the callback with default dimensions immediately
class ResizeObserverMock {
  private callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }

  observe(target: Element) {
    // Default dimensions for virtualized list testing
    // These ensure AutoSizer provides dimensions even when CSS can't be computed
    let width = 600;
    let height = 400;

    const htmlTarget = target as HTMLElement;

    // Try to get dimensions from inline style first (for test wrappers)
    // Only accept pixel values, not percentages
    if (htmlTarget.style.width && !htmlTarget.style.width.includes('%')) {
      const parsedWidth = parseInt(htmlTarget.style.width, 10);
      if (!isNaN(parsedWidth) && parsedWidth > 0) width = parsedWidth;
    }
    if (htmlTarget.style.height && !htmlTarget.style.height.includes('%')) {
      const parsedHeight = parseInt(htmlTarget.style.height, 10);
      if (!isNaN(parsedHeight) && parsedHeight > 0) height = parsedHeight;
    }

    // Fall back to offset dimensions if available
    if (htmlTarget.offsetWidth > 0) width = htmlTarget.offsetWidth;
    if (htmlTarget.offsetHeight > 0) height = htmlTarget.offsetHeight;

    const entry = {
      target,
      contentRect: {
        width,
        height,
        top: 0,
        left: 0,
        bottom: height,
        right: width,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      },
      borderBoxSize: [{ inlineSize: width, blockSize: height }],
      contentBoxSize: [{ inlineSize: width, blockSize: height }],
      devicePixelContentBoxSize: [{ inlineSize: width, blockSize: height }],
    } as unknown as ResizeObserverEntry;

    // Call synchronously to ensure AutoSizer has dimensions immediately in tests
    this.callback([entry], this);
  }

  unobserve = vi.fn();
  disconnect = vi.fn();
}
global.ResizeObserver = ResizeObserverMock;

// Mock matchMedia for theme detection (jsdom doesn't support it)
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: (_listener: () => void) => {
      // No-op for mock
    },
    removeListener: (_listener: () => void) => {
      // No-op for mock
    },
    addEventListener: (_type: string, _listener: () => void) => {
      // No-op for mock
    },
    removeEventListener: (_type: string, _listener: () => void) => {
      // No-op for mock
    },
    dispatchEvent: () => false,
  }),
});

// Clean up after each test to prevent test pollution
afterEach(() => {
  cleanup();
});
