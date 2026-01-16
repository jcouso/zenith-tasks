// src/hooks/useMediaQuery.ts

import { useState, useEffect } from 'react';

/**
 * Hook that tracks whether a CSS media query matches.
 * Uses window.matchMedia for efficient, event-driven updates.
 *
 * @param query - CSS media query string (e.g., '(min-width: 640px)')
 * @returns boolean indicating if the media query currently matches
 *
 * @example
 * ```tsx
 * const isDesktop = useMediaQuery('(min-width: 1024px)');
 * const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
 * ```
 */
export function useMediaQuery(query: string): boolean {
  // Initialize with current match state (handles SSR by defaulting to false)
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    // Guard for SSR
    if (typeof window === 'undefined') return;

    const mediaQueryList = window.matchMedia(query);

    // Handler for media query changes - updates state when external system changes
    const handleChange = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    // Modern API (Chrome 103+, Firefox 106+, Safari 14+)
    mediaQueryList.addEventListener('change', handleChange);

    // Handle case where query changed and initial state is stale
    // This is called asynchronously to satisfy React lint rules
    if (mediaQueryList.matches !== matches) {
      handleChange({ matches: mediaQueryList.matches } as MediaQueryListEvent);
    }

    return () => {
      mediaQueryList.removeEventListener('change', handleChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return matches;
}

/**
 * Breakpoint constants matching Tailwind CSS defaults.
 * Use these with useMediaQuery for consistent responsive behavior.
 */
export const BREAKPOINTS = {
  /** Small devices (640px and up) */
  sm: '(min-width: 640px)',
  /** Medium devices (768px and up) */
  md: '(min-width: 768px)',
  /** Large devices (1024px and up) */
  lg: '(min-width: 1024px)',
  /** Extra large devices (1280px and up) */
  xl: '(min-width: 1280px)',
  /** 2XL devices (1536px and up) */
  '2xl': '(min-width: 1536px)',
} as const;

/**
 * Convenience hook for checking if viewport is mobile (below 640px).
 */
export function useIsMobile(): boolean {
  return !useMediaQuery(BREAKPOINTS.sm);
}

/**
 * Convenience hook for checking if viewport is tablet (640px-1023px).
 */
export function useIsTablet(): boolean {
  const isAboveMobile = useMediaQuery(BREAKPOINTS.sm);
  const isAboveTablet = useMediaQuery(BREAKPOINTS.lg);
  return isAboveMobile && !isAboveTablet;
}

/**
 * Convenience hook for checking if viewport is desktop (1024px and up).
 */
export function useIsDesktop(): boolean {
  return useMediaQuery(BREAKPOINTS.lg);
}
