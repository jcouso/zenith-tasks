// src/lib/commands/recentCommands.ts

import type { RecentCommandEntry } from '@/types/command';

/** Storage key for recent commands */
const STORAGE_KEY = 'commandPalette:recent';

/** Maximum number of recent commands to store */
export const MAX_RECENT = 8;

/**
 * Validates that a value is a valid RecentCommandEntry array.
 */
function isValidRecentEntries(value: unknown): value is RecentCommandEntry[] {
  if (!Array.isArray(value)) {
    return false;
  }
  return value.every(
    (entry) =>
      typeof entry === 'object' &&
      entry !== null &&
      typeof (entry as RecentCommandEntry).id === 'string' &&
      typeof (entry as RecentCommandEntry).timestamp === 'number'
  );
}

/**
 * Get recent command IDs in order (most recent first).
 * Safe: catches errors, validates shape, returns empty array on failure.
 *
 * @returns Array of recent command IDs
 */
export function getRecentCommandIds(): string[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return [];
    }

    const parsed: unknown = JSON.parse(stored);
    if (!isValidRecentEntries(parsed)) {
      return [];
    }

    // Sort by timestamp descending (most recent first) and extract IDs
    return parsed
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_RECENT)
      .map((entry) => entry.id);
  } catch {
    // JSON parse error or localStorage access error
    return [];
  }
}

/**
 * Add a command ID to the recent list.
 * Safe: catches errors, deduplicates, limits size.
 *
 * @param id - The command ID to add
 */
export function addRecentCommandId(id: string): void {
  try {
    const entries = getRecentEntries();

    // Remove existing entry with same ID (will be re-added at front)
    const filtered = entries.filter((entry) => entry.id !== id);

    // Add new entry at the front
    const newEntry: RecentCommandEntry = {
      id,
      timestamp: Date.now(),
    };

    // Limit to MAX_RECENT entries
    const updated = [newEntry, ...filtered].slice(0, MAX_RECENT);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // localStorage quota exceeded or access error - silently fail
  }
}

/**
 * Clear all recent commands.
 * Safe: catches errors.
 */
export function clearRecentCommands(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // localStorage access error - silently fail
  }
}

/**
 * Internal helper to get raw entries.
 */
function getRecentEntries(): RecentCommandEntry[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return [];
    }

    const parsed: unknown = JSON.parse(stored);
    if (!isValidRecentEntries(parsed)) {
      return [];
    }

    return parsed;
  } catch {
    return [];
  }
}
