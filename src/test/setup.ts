import '@testing-library/jest-dom';
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';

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
