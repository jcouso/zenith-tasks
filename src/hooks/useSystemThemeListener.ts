// src/hooks/useSystemThemeListener.ts
import { useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';

/**
 * Hook that listens for system theme changes and updates the UI store.
 *
 * Usage: Call this hook once at the app root level (e.g., in App.tsx).
 *
 * Features:
 * - Detects system theme preference on mount
 * - Updates store when system preference changes
 * - Store actions handle theme application (no duplicate logic)
 * - SSR-safe with typeof window guard
 * - Properly cleans up listener on unmount (prevents HMR memory leaks)
 */
export function useSystemThemeListener(): void {
  const setSystemTheme = useUIStore((state) => state.setSystemTheme);

  useEffect(() => {
    // SSR guard - no window available during server-side rendering
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };

    // Set initial value
    handleChange(mediaQuery);

    // Add listener for changes
    mediaQuery.addEventListener('change', handleChange);

    // Cleanup on unmount - prevents memory leaks during HMR
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [setSystemTheme]);
}
