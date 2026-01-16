// src/components/ui/KeyboardShortcutsModal/useShortcutFilter.ts

import { useMemo } from 'react';
import {
  SHORTCUT_REGISTRY,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  type ShortcutDefinition,
  type ShortcutCategory,
} from '@/lib/keyboard';

export interface FilteredShortcuts {
  /** All shortcuts matching the query */
  shortcuts: ShortcutDefinition[];
  /** Shortcuts grouped by category */
  byCategory: Record<ShortcutCategory, ShortcutDefinition[]>;
  /** Categories that have at least one matching shortcut (in display order) */
  categories: ShortcutCategory[];
  /** Whether there are any results */
  hasResults: boolean;
}

/**
 * Hook to filter shortcuts based on a search query.
 * Searches across descriptions, key names, and category names.
 *
 * @param query - The search query to filter by
 * @returns Filtered shortcuts grouped by category
 */
export function useShortcutFilter(query: string): FilteredShortcuts {
  return useMemo(() => {
    const trimmedQuery = query.trim().toLowerCase();

    // If no query, return all shortcuts
    let filteredShortcuts: ShortcutDefinition[];
    if (!trimmedQuery) {
      filteredShortcuts = SHORTCUT_REGISTRY;
    } else {
      filteredShortcuts = SHORTCUT_REGISTRY.filter((shortcut) => {
        // Search in description
        if (shortcut.description.toLowerCase().includes(trimmedQuery)) {
          return true;
        }

        // Search in key names
        const keyMatches = shortcut.combos.some((combo) =>
          combo.keys.some((key) => key.toLowerCase().includes(trimmedQuery))
        );
        if (keyMatches) {
          return true;
        }

        // Search in category name
        const categoryName = CATEGORY_LABELS[shortcut.category].toLowerCase();
        if (categoryName.includes(trimmedQuery)) {
          return true;
        }

        // Search in range if present
        if (shortcut.range?.includes(trimmedQuery)) {
          return true;
        }

        return false;
      });
    }

    // Group by category
    const byCategory = CATEGORY_ORDER.reduce(
      (acc, category) => {
        acc[category] = filteredShortcuts.filter((s) => s.category === category);
        return acc;
      },
      {} as Record<ShortcutCategory, ShortcutDefinition[]>
    );

    // Get categories that have at least one shortcut
    const categories = CATEGORY_ORDER.filter((cat) => byCategory[cat].length > 0);

    return {
      shortcuts: filteredShortcuts,
      byCategory,
      categories,
      hasResults: filteredShortcuts.length > 0,
    };
  }, [query]);
}
