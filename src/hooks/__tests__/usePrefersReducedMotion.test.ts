import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePrefersReducedMotion } from '../usePrefersReducedMotion';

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

function simulateMediaQueryChange(query: string, newMatches: boolean) {
  const listeners = listenerMap.get(query);
  if (listeners) {
    listeners.forEach((listener) => {
      listener({ matches: newMatches } as MediaQueryListEvent);
    });
  }
}

describe('usePrefersReducedMotion', () => {
  let originalMatchMedia: typeof window.matchMedia;
  const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    listenerMap.clear();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    listenerMap.clear();
  });

  it('returns correct initial value when reduced motion is preferred', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, true));

    const { result } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(true);
  });

  it('returns correct initial value when reduced motion is not preferred', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    const { result } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(false);
  });

  it('updates on media query change from false to true', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    const { result } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(false);

    act(() => {
      simulateMediaQueryChange(REDUCED_MOTION_QUERY, true);
    });

    expect(result.current).toBe(true);
  });

  it('updates on media query change from true to false', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, true));

    const { result } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(true);

    act(() => {
      simulateMediaQueryChange(REDUCED_MOTION_QUERY, false);
    });

    expect(result.current).toBe(false);
  });

  it('adds event listener on mount', () => {
    const mockMql = createMockMediaQueryList(REDUCED_MOTION_QUERY, false);
    window.matchMedia = vi.fn(() => mockMql);

    renderHook(() => usePrefersReducedMotion());

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(mockMql.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('cleans up listener on unmount', () => {
    const mockMql = createMockMediaQueryList(REDUCED_MOTION_QUERY, false);
    window.matchMedia = vi.fn(() => mockMql);

    const { unmount } = renderHook(() => usePrefersReducedMotion());

    unmount();

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(mockMql.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('handles multiple rapid changes', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    const { result } = renderHook(() => usePrefersReducedMotion());

    act(() => {
      simulateMediaQueryChange(REDUCED_MOTION_QUERY, true);
      simulateMediaQueryChange(REDUCED_MOTION_QUERY, false);
      simulateMediaQueryChange(REDUCED_MOTION_QUERY, true);
    });

    expect(result.current).toBe(true);
  });
});
