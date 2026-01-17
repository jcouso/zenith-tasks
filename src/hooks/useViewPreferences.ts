// src/hooks/useViewPreferences.ts
import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'taskflow-view-preferences';

/**
 * View mode for the Tags View.
 */
export type TagsViewMode = 'list' | 'cloud';

/**
 * View preferences state.
 */
interface ViewPreferences {
  tagsViewMode: TagsViewMode;
}

const DEFAULT_PREFERENCES: ViewPreferences = {
  tagsViewMode: 'list',
};

/**
 * Safely reads a value from localStorage with fallback.
 * Handles cases where localStorage is unavailable (SSR, private browsing, etc.).
 *
 * @param key - Storage key
 * @param defaultValue - Default value if not found or error
 * @returns Parsed value or default
 */
function safeGetStorage<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return defaultValue;
    return JSON.parse(stored) as T;
  } catch {
    return defaultValue;
  }
}

/**
 * Safely writes a value to localStorage.
 * Silently fails if localStorage is unavailable.
 *
 * @param key - Storage key
 * @param value - Value to store
 */
function safeSetStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Silently fail - storage unavailable
  }
}

/**
 * Hook for managing Tags View mode preference (list vs cloud).
 *
 * Persists preference to localStorage with safe fallback for:
 * - SSR environments
 * - Private browsing mode
 * - Storage quota exceeded
 *
 * @returns Tuple of [mode, setMode]
 *
 * @example
 * ```tsx
 * function TagsViewHeader() {
 *   const [viewMode, setViewMode] = useTagsViewMode();
 *
 *   return (
 *     <div>
 *       <button onClick={() => setViewMode('list')}>List</button>
 *       <button onClick={() => setViewMode('cloud')}>Cloud</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useTagsViewMode(): [TagsViewMode, (mode: TagsViewMode) => void] {
  // Initialize from localStorage on first render
  const [mode, setModeState] = useState<TagsViewMode>(() => {
    const prefs = safeGetStorage<ViewPreferences>(STORAGE_KEY, DEFAULT_PREFERENCES);
    return prefs.tagsViewMode;
  });

  // Sync with localStorage when mode changes
  const setMode = useCallback((newMode: TagsViewMode) => {
    setModeState(newMode);
    const currentPrefs = safeGetStorage<ViewPreferences>(STORAGE_KEY, DEFAULT_PREFERENCES);
    safeSetStorage(STORAGE_KEY, { ...currentPrefs, tagsViewMode: newMode });
  }, []);

  // Listen for storage changes from other tabs
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const prefs = JSON.parse(event.newValue) as Partial<ViewPreferences>;
          if (prefs.tagsViewMode !== undefined && prefs.tagsViewMode !== mode) {
            setModeState(prefs.tagsViewMode);
          }
        } catch {
          // Ignore parse errors
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [mode]);

  return [mode, setMode];
}

export type { ViewPreferences };
