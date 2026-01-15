// src/lib/theme-utils.ts

/**
 * Centralized theme utilities for dark mode support.
 * Provides functions for detecting and applying themes consistently.
 */

/**
 * Get the current system theme preference.
 * Returns 'light' if window is not available (SSR safety).
 */
export const getSystemTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/**
 * Apply a theme by adding/removing the 'dark' class on documentElement.
 * No-op if document is not available (SSR safety).
 *
 * @param theme - The theme to apply ('light' or 'dark')
 */
export const applyTheme = (theme: 'light' | 'dark'): void => {
  if (typeof document === 'undefined') return;
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
};

/**
 * Compute the effective theme based on user preference and system theme.
 *
 * @param preference - User's theme preference ('light', 'dark', or 'system')
 * @param systemTheme - Current system theme
 * @returns The effective theme to apply
 */
export const computeEffectiveTheme = (
  preference: 'light' | 'dark' | 'system',
  systemTheme: 'light' | 'dark'
): 'light' | 'dark' => {
  return preference === 'system' ? systemTheme : preference;
};

/**
 * Subscribe to system theme preference changes.
 * Returns a cleanup function to remove the listener.
 *
 * This function is extracted for testability - it wraps the matchMedia API
 * in a way that can be easily mocked and tested.
 *
 * @param callback - Function called with 'light' or 'dark' when system preference changes
 * @returns Cleanup function to remove the event listener
 */
export const subscribeToSystemTheme = (
  callback: (theme: 'light' | 'dark') => void
): (() => void) => {
  if (typeof window === 'undefined') {
    // SSR safety: return no-op cleanup function
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    return () => {};
  }

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
    callback(e.matches ? 'dark' : 'light');
  };

  // Add listener
  mediaQuery.addEventListener('change', handleChange);

  // Return cleanup function
  return () => {
    mediaQuery.removeEventListener('change', handleChange);
  };
};

/**
 * Inline script for index.html to prevent Flash of Unstyled Content (FOUC).
 * This script runs synchronously before CSS loads to apply the correct theme immediately.
 *
 * Usage: Add to <head> before stylesheets:
 * <script>{themeInitScript}</script>
 */
export const themeInitScript = `
  (function() {
    try {
      var stored = localStorage.getItem('taskflow-ui');
      var parsed = stored ? JSON.parse(stored) : null;
      var pref = parsed && parsed.state && parsed.state.themePreference || 'system';
      var sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (pref === 'dark' || (pref === 'system' && sysDark)) {
        document.documentElement.classList.add('dark');
      }
    } catch (e) {}
  })();
`;
