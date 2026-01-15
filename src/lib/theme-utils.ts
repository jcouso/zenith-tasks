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
