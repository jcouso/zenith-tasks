// src/hooks/__tests__/useMediaQuery.test.ts

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  useMediaQuery,
  useIsMobile,
  useIsTablet,
  useIsDesktop,
  BREAKPOINTS,
} from '../useMediaQuery';

// Store for media query listeners
type MediaQueryListener = (event: MediaQueryListEvent) => void;
const listenerMap = new Map<string, Set<MediaQueryListener>>();

function createMockMediaQueryList(query: string, matches: boolean): MediaQueryList {
  if (!listenerMap.has(query)) {
    listenerMap.set(query, new Set());
  }

  const listeners = listenerMap.get(query)!;

  return {
    matches,
    media: query,
    onchange: null,
    addListener: vi.fn((listener: MediaQueryListener) => {
      listeners.add(listener);
    }),
    removeListener: vi.fn((listener: MediaQueryListener) => {
      listeners.delete(listener);
    }),
    addEventListener: vi.fn((type: string, listener: MediaQueryListener) => {
      if (type === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn((type: string, listener: MediaQueryListener) => {
      if (type === 'change') {
        listeners.delete(listener);
      }
    }),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;
}

// Helper to simulate media query change
function simulateMediaQueryChange(query: string, newMatches: boolean) {
  const listeners = listenerMap.get(query);
  if (listeners) {
    listeners.forEach((listener) => {
      listener({ matches: newMatches } as MediaQueryListEvent);
    });
  }
}

describe('useMediaQuery', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    listenerMap.clear();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    listenerMap.clear();
  });

  it('returns initial match state', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, true));

    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'));

    expect(result.current).toBe(true);
  });

  it('returns false when query does not match', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'));

    expect(result.current).toBe(false);
  });

  it('updates when media query changes', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'));

    expect(result.current).toBe(false);

    // Simulate viewport change
    act(() => {
      simulateMediaQueryChange('(min-width: 1024px)', true);
    });

    expect(result.current).toBe(true);
  });

  it('adds event listener on mount', () => {
    const mockMql = createMockMediaQueryList('(min-width: 640px)', true);
    window.matchMedia = vi.fn(() => mockMql);

    renderHook(() => useMediaQuery('(min-width: 640px)'));

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(mockMql.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('removes event listener on unmount', () => {
    const mockMql = createMockMediaQueryList('(min-width: 640px)', true);
    window.matchMedia = vi.fn(() => mockMql);

    const { unmount } = renderHook(() => useMediaQuery('(min-width: 640px)'));

    unmount();

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(mockMql.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('handles query changes', () => {
    window.matchMedia = vi.fn((query: string) =>
      createMockMediaQueryList(query, query === '(min-width: 640px)')
    );

    const { result, rerender } = renderHook(({ query }) => useMediaQuery(query), {
      initialProps: { query: '(min-width: 640px)' },
    });

    expect(result.current).toBe(true);

    rerender({ query: '(min-width: 1024px)' });

    expect(result.current).toBe(false);
  });
});

describe('BREAKPOINTS', () => {
  it('has correct breakpoint values', () => {
    expect(BREAKPOINTS.sm).toBe('(min-width: 640px)');
    expect(BREAKPOINTS.md).toBe('(min-width: 768px)');
    expect(BREAKPOINTS.lg).toBe('(min-width: 1024px)');
    expect(BREAKPOINTS.xl).toBe('(min-width: 1280px)');
    expect(BREAKPOINTS['2xl']).toBe('(min-width: 1536px)');
  });
});

describe('useIsMobile', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    listenerMap.clear();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    listenerMap.clear();
  });

  it('returns true when viewport is below 640px', () => {
    window.matchMedia = vi.fn((query: string) => {
      const matches = query === '(min-width: 640px)' ? false : false;
      return createMockMediaQueryList(query, matches);
    });

    const { result } = renderHook(() => useIsMobile());

    expect(result.current).toBe(true);
  });

  it('returns false when viewport is 640px or above', () => {
    window.matchMedia = vi.fn((query: string) => {
      const matches = query === '(min-width: 640px)' ? true : false;
      return createMockMediaQueryList(query, matches);
    });

    const { result } = renderHook(() => useIsMobile());

    expect(result.current).toBe(false);
  });
});

describe('useIsTablet', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    listenerMap.clear();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    listenerMap.clear();
  });

  it('returns true when viewport is between 640px and 1023px', () => {
    window.matchMedia = vi.fn((query: string) => {
      if (query === '(min-width: 640px)') return createMockMediaQueryList(query, true);
      if (query === '(min-width: 1024px)') return createMockMediaQueryList(query, false);
      return createMockMediaQueryList(query, false);
    });

    const { result } = renderHook(() => useIsTablet());

    expect(result.current).toBe(true);
  });

  it('returns false when viewport is below 640px', () => {
    window.matchMedia = vi.fn((query: string) => {
      if (query === '(min-width: 640px)') return createMockMediaQueryList(query, false);
      if (query === '(min-width: 1024px)') return createMockMediaQueryList(query, false);
      return createMockMediaQueryList(query, false);
    });

    const { result } = renderHook(() => useIsTablet());

    expect(result.current).toBe(false);
  });

  it('returns false when viewport is 1024px or above', () => {
    window.matchMedia = vi.fn((query: string) => {
      if (query === '(min-width: 640px)') return createMockMediaQueryList(query, true);
      if (query === '(min-width: 1024px)') return createMockMediaQueryList(query, true);
      return createMockMediaQueryList(query, false);
    });

    const { result } = renderHook(() => useIsTablet());

    expect(result.current).toBe(false);
  });
});

describe('useIsDesktop', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    listenerMap.clear();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    listenerMap.clear();
  });

  it('returns true when viewport is 1024px or above', () => {
    window.matchMedia = vi.fn((query: string) => {
      const matches = query === '(min-width: 1024px)' ? true : true;
      return createMockMediaQueryList(query, matches);
    });

    const { result } = renderHook(() => useIsDesktop());

    expect(result.current).toBe(true);
  });

  it('returns false when viewport is below 1024px', () => {
    window.matchMedia = vi.fn((query: string) => {
      const matches = query === '(min-width: 1024px)' ? false : true;
      return createMockMediaQueryList(query, matches);
    });

    const { result } = renderHook(() => useIsDesktop());

    expect(result.current).toBe(false);
  });
});
