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
    // Immediately trigger callback with target's dimensions or defaults
    // This simulates the browser reporting the element's size
    const entry = {
      target,
      contentRect: {
        width: (target as HTMLElement).offsetWidth || 300,
        height: (target as HTMLElement).offsetHeight || 400,
        top: 0,
        left: 0,
        bottom: (target as HTMLElement).offsetHeight || 400,
        right: (target as HTMLElement).offsetWidth || 300,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      },
      borderBoxSize: [{ inlineSize: 300, blockSize: 400 }],
      contentBoxSize: [{ inlineSize: 300, blockSize: 400 }],
      devicePixelContentBoxSize: [{ inlineSize: 300, blockSize: 400 }],
    } as unknown as ResizeObserverEntry;

    // Call in next tick to simulate async behavior
    setTimeout(() => {
      this.callback([entry], this);
    }, 0);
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
