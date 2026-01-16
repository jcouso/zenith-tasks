// src/components/ui/KeyboardShortcutsModal/__tests__/useShortcutFilter.test.ts

import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useShortcutFilter } from '../useShortcutFilter';

describe('useShortcutFilter', () => {
  describe('empty search shows all shortcuts', () => {
    it('returns all shortcuts when query is empty', () => {
      const { result } = renderHook(() => useShortcutFilter(''));

      expect(result.current.hasResults).toBe(true);
      expect(result.current.shortcuts.length).toBeGreaterThan(0);
      expect(result.current.categories.length).toBeGreaterThan(0);
    });

    it('returns all shortcuts when query is only whitespace', () => {
      const { result } = renderHook(() => useShortcutFilter('   '));

      expect(result.current.hasResults).toBe(true);
      expect(result.current.shortcuts.length).toBeGreaterThan(0);
    });
  });

  describe('search filters shortcuts by description', () => {
    it('filters by description containing query', () => {
      const { result } = renderHook(() => useShortcutFilter('task'));

      expect(result.current.hasResults).toBe(true);
      // All returned shortcuts should have "task" in their description
      result.current.shortcuts.forEach((shortcut) => {
        const matchesDescription = shortcut.description.toLowerCase().includes('task');
        const matchesKey = shortcut.combos.some((c) =>
          c.keys.some((k) => k.toLowerCase().includes('task'))
        );
        const matchesCategory = ['navigation', 'actions', 'views', 'search-commands'].some((cat) =>
          cat.includes('task')
        );
        // At least one condition should be true
        expect(matchesDescription || matchesKey || matchesCategory).toBe(true);
      });
    });

    it('finds "Move selection" shortcuts', () => {
      const { result } = renderHook(() => useShortcutFilter('selection'));

      expect(result.current.hasResults).toBe(true);
      const hasSelectionShortcut = result.current.shortcuts.some((s) =>
        s.description.toLowerCase().includes('selection')
      );
      expect(hasSelectionShortcut).toBe(true);
    });
  });

  describe('search filters shortcuts by key', () => {
    it('filters by key name "j"', () => {
      const { result } = renderHook(() => useShortcutFilter('j'));

      expect(result.current.hasResults).toBe(true);
      const hasJKey = result.current.shortcuts.some((s) =>
        s.combos.some((c) => c.keys.some((k) => k.toLowerCase().includes('j')))
      );
      expect(hasJKey).toBe(true);
    });

    it('filters by "Enter" key', () => {
      const { result } = renderHook(() => useShortcutFilter('enter'));

      expect(result.current.hasResults).toBe(true);
      const hasEnterKey = result.current.shortcuts.some((s) =>
        s.combos.some((c) => c.keys.some((k) => k.toLowerCase().includes('enter')))
      );
      expect(hasEnterKey).toBe(true);
    });

    it('filters by "Escape" key', () => {
      const { result } = renderHook(() => useShortcutFilter('escape'));

      expect(result.current.hasResults).toBe(true);
      const hasEscapeKey = result.current.shortcuts.some((s) =>
        s.combos.some((c) => c.keys.some((k) => k.toLowerCase().includes('escape')))
      );
      expect(hasEscapeKey).toBe(true);
    });
  });

  describe('search is case-insensitive', () => {
    it('"DELETE" and "delete" return same results', () => {
      const { result: upperResult } = renderHook(() => useShortcutFilter('DELETE'));
      const { result: lowerResult } = renderHook(() => useShortcutFilter('delete'));

      expect(upperResult.current.shortcuts.length).toBe(lowerResult.current.shortcuts.length);
      expect(upperResult.current.shortcuts.map((s) => s.id).sort()).toEqual(
        lowerResult.current.shortcuts.map((s) => s.id).sort()
      );
    });

    it('"MOVE" and "move" return same results', () => {
      const { result: upperResult } = renderHook(() => useShortcutFilter('MOVE'));
      const { result: lowerResult } = renderHook(() => useShortcutFilter('move'));

      expect(upperResult.current.shortcuts.length).toBe(lowerResult.current.shortcuts.length);
    });

    it('"Navigation" and "navigation" return same results', () => {
      const { result: titleResult } = renderHook(() => useShortcutFilter('Navigation'));
      const { result: lowerResult } = renderHook(() => useShortcutFilter('navigation'));

      expect(titleResult.current.shortcuts.length).toBe(lowerResult.current.shortcuts.length);
    });
  });

  describe('no results state displays correctly', () => {
    it('returns empty results for non-existent term', () => {
      const { result } = renderHook(() => useShortcutFilter('xyznonexistent123'));

      expect(result.current.hasResults).toBe(false);
      expect(result.current.shortcuts.length).toBe(0);
      expect(result.current.categories.length).toBe(0);
    });

    it('returns empty byCategory records when no results', () => {
      const { result } = renderHook(() => useShortcutFilter('xyznonexistent123'));

      expect(result.current.byCategory.navigation.length).toBe(0);
      expect(result.current.byCategory.actions.length).toBe(0);
      expect(result.current.byCategory.views.length).toBe(0);
      expect(result.current.byCategory['search-commands'].length).toBe(0);
    });
  });

  describe('categories with no matching shortcuts are hidden', () => {
    it('only includes categories that have matching shortcuts', () => {
      // Search for something that should only be in one category
      const { result } = renderHook(() => useShortcutFilter('palette'));

      expect(result.current.hasResults).toBe(true);
      // Should only include search-commands category
      expect(result.current.categories).toContain('search-commands');
      // Categories without palette should not be in the list
      result.current.categories.forEach((cat) => {
        expect(result.current.byCategory[cat].length).toBeGreaterThan(0);
      });
    });

    it('excludes empty categories from the categories array', () => {
      const { result } = renderHook(() => useShortcutFilter('today'));

      // "today" should only match in views category
      expect(result.current.hasResults).toBe(true);
      expect(result.current.categories).toContain('views');
      // Check that navigation doesn't contain "today" matches
      expect(result.current.byCategory.navigation.length).toBe(0);
    });
  });

  describe('grouping by category', () => {
    it('groups shortcuts into correct categories', () => {
      const { result } = renderHook(() => useShortcutFilter(''));

      // Navigation category should have navigation shortcuts
      expect(result.current.byCategory.navigation.length).toBeGreaterThan(0);
      result.current.byCategory.navigation.forEach((s) => {
        expect(s.category).toBe('navigation');
      });

      // Actions category should have action shortcuts
      expect(result.current.byCategory.actions.length).toBeGreaterThan(0);
      result.current.byCategory.actions.forEach((s) => {
        expect(s.category).toBe('actions');
      });
    });

    it('maintains category order', () => {
      const { result } = renderHook(() => useShortcutFilter(''));

      const expectedOrder = ['navigation', 'actions', 'views', 'search-commands'];
      expect(result.current.categories).toEqual(expectedOrder);
    });
  });

  describe('search by category name', () => {
    it('finds all navigation shortcuts when searching "navigation"', () => {
      const { result } = renderHook(() => useShortcutFilter('navigation'));

      expect(result.current.hasResults).toBe(true);
      // All navigation shortcuts should be included
      const hasNavigationShortcuts = result.current.shortcuts.some(
        (s) => s.category === 'navigation'
      );
      expect(hasNavigationShortcuts).toBe(true);
    });

    it('finds all action shortcuts when searching "actions"', () => {
      const { result } = renderHook(() => useShortcutFilter('actions'));

      expect(result.current.hasResults).toBe(true);
      const hasActionShortcuts = result.current.shortcuts.some((s) => s.category === 'actions');
      expect(hasActionShortcuts).toBe(true);
    });
  });

  describe('search by range', () => {
    it('finds priority shortcut when searching "1-4"', () => {
      const { result } = renderHook(() => useShortcutFilter('1-4'));

      expect(result.current.hasResults).toBe(true);
      const hasPriorityShortcut = result.current.shortcuts.some((s) => s.range === '1-4');
      expect(hasPriorityShortcut).toBe(true);
    });
  });
});
