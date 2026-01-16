// src/lib/keyboard/__tests__/shortcutRegistry.test.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  SHORTCUT_REGISTRY,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  getShortcutsByCategory,
  getCategoriesWithShortcuts,
  detectPlatform,
  formatKeyForDisplay,
  getDisplayCombo,
} from '../shortcutRegistry';

describe('shortcutRegistry', () => {
  describe('SHORTCUT_REGISTRY', () => {
    it('contains shortcuts for all required categories', () => {
      const categories = new Set(SHORTCUT_REGISTRY.map((s) => s.category));

      expect(categories.has('navigation')).toBe(true);
      expect(categories.has('actions')).toBe(true);
      expect(categories.has('views')).toBe(true);
      expect(categories.has('search-commands')).toBe(true);
    });

    it('all shortcuts have required fields', () => {
      SHORTCUT_REGISTRY.forEach((shortcut) => {
        expect(shortcut.id).toBeDefined();
        expect(shortcut.id.length).toBeGreaterThan(0);
        expect(shortcut.combos).toBeDefined();
        expect(shortcut.combos.length).toBeGreaterThan(0);
        expect(shortcut.description).toBeDefined();
        expect(shortcut.description.length).toBeGreaterThan(0);
        expect(shortcut.category).toBeDefined();
      });
    });

    it('all combos have keys', () => {
      SHORTCUT_REGISTRY.forEach((shortcut) => {
        shortcut.combos.forEach((combo) => {
          expect(combo.keys).toBeDefined();
          expect(combo.keys.length).toBeGreaterThan(0);
        });
      });
    });

    it('has unique shortcut IDs', () => {
      const ids = SHORTCUT_REGISTRY.map((s) => s.id);
      const uniqueIds = new Set(ids);
      expect(ids.length).toBe(uniqueIds.size);
    });

    it('contains navigation shortcuts j, k, Enter, Escape', () => {
      const navigationKeys = SHORTCUT_REGISTRY.filter((s) => s.category === 'navigation').flatMap(
        (s) => s.combos.flatMap((c) => c.keys)
      );

      expect(navigationKeys).toContain('j');
      expect(navigationKeys).toContain('k');
      expect(navigationKeys).toContain('Enter');
      expect(navigationKeys).toContain('Escape');
    });

    it('contains action shortcuts d, Delete, Backspace, e', () => {
      const actionKeys = SHORTCUT_REGISTRY.filter((s) => s.category === 'actions').flatMap((s) =>
        s.combos.flatMap((c) => c.keys)
      );

      expect(actionKeys).toContain('d');
      expect(actionKeys).toContain('Delete');
      expect(actionKeys).toContain('Backspace');
      expect(actionKeys).toContain('e');
    });

    it('contains view shortcuts t, s, i', () => {
      const viewKeys = SHORTCUT_REGISTRY.filter((s) => s.category === 'views').flatMap((s) =>
        s.combos.flatMap((c) => c.keys)
      );

      expect(viewKeys).toContain('t');
      expect(viewKeys).toContain('s');
      expect(viewKeys).toContain('i');
    });

    it('contains search-commands shortcuts /, ?', () => {
      const searchKeys = SHORTCUT_REGISTRY.filter((s) => s.category === 'search-commands').flatMap(
        (s) => s.combos.flatMap((c) => c.keys)
      );

      expect(searchKeys).toContain('/');
      expect(searchKeys).toContain('?');
    });
  });

  describe('CATEGORY_LABELS', () => {
    it('has labels for all categories', () => {
      expect(CATEGORY_LABELS.navigation).toBe('Navigation');
      expect(CATEGORY_LABELS.actions).toBe('Actions');
      expect(CATEGORY_LABELS.views).toBe('Views');
      expect(CATEGORY_LABELS['search-commands']).toBe('Search & Commands');
    });
  });

  describe('CATEGORY_ORDER', () => {
    it('contains all categories in correct order', () => {
      expect(CATEGORY_ORDER).toEqual(['navigation', 'actions', 'views', 'search-commands']);
    });
  });

  describe('getShortcutsByCategory', () => {
    it('returns shortcuts for navigation category', () => {
      const shortcuts = getShortcutsByCategory('navigation');
      expect(shortcuts.length).toBeGreaterThan(0);
      shortcuts.forEach((s) => expect(s.category).toBe('navigation'));
    });

    it('returns shortcuts for actions category', () => {
      const shortcuts = getShortcutsByCategory('actions');
      expect(shortcuts.length).toBeGreaterThan(0);
      shortcuts.forEach((s) => expect(s.category).toBe('actions'));
    });
  });

  describe('getCategoriesWithShortcuts', () => {
    it('returns all categories that have shortcuts', () => {
      const categories = getCategoriesWithShortcuts();

      expect(categories).toContain('navigation');
      expect(categories).toContain('actions');
      expect(categories).toContain('views');
      expect(categories).toContain('search-commands');
    });

    it('returns categories in display order', () => {
      const categories = getCategoriesWithShortcuts();
      expect(categories).toEqual(CATEGORY_ORDER);
    });
  });

  describe('detectPlatform', () => {
    beforeEach(() => {
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' });
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('returns "mac" for Mac userAgentData', () => {
      vi.stubGlobal('navigator', { userAgentData: { platform: 'macOS' } });
      expect(detectPlatform()).toBe('mac');
    });

    it('returns "mac" for iOS userAgentData', () => {
      vi.stubGlobal('navigator', { userAgentData: { platform: 'iOS' } });
      expect(detectPlatform()).toBe('mac');
    });

    it('returns "mac" for Mac userAgent', () => {
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' });
      expect(detectPlatform()).toBe('mac');
    });

    it('returns "mac" for iPhone userAgent', () => {
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0)' });
      expect(detectPlatform()).toBe('mac');
    });

    it('returns "mac" for iPad userAgent', () => {
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0)' });
      expect(detectPlatform()).toBe('mac');
    });

    it('returns "other" for Windows userAgentData', () => {
      vi.stubGlobal('navigator', { userAgentData: { platform: 'Windows' } });
      expect(detectPlatform()).toBe('other');
    });

    it('returns "other" for Windows userAgent', () => {
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' });
      expect(detectPlatform()).toBe('other');
    });

    it('returns "other" when navigator is undefined', () => {
      vi.stubGlobal('navigator', undefined);
      expect(detectPlatform()).toBe('other');
    });
  });

  describe('formatKeyForDisplay', () => {
    it('formats Cmd key for Mac', () => {
      expect(formatKeyForDisplay('Cmd', 'mac')).toBe('\u2318');
    });

    it('formats Cmd key for Windows as Ctrl', () => {
      expect(formatKeyForDisplay('Cmd', 'other')).toBe('Ctrl');
    });

    it('formats Ctrl key for Mac', () => {
      expect(formatKeyForDisplay('Ctrl', 'mac')).toBe('\u2303');
    });

    it('formats Ctrl key for Windows', () => {
      expect(formatKeyForDisplay('Ctrl', 'other')).toBe('Ctrl');
    });

    it('formats Enter key', () => {
      expect(formatKeyForDisplay('Enter', 'mac')).toBe('\u21A9');
      expect(formatKeyForDisplay('Enter', 'other')).toBe('Enter');
    });

    it('formats Escape key', () => {
      expect(formatKeyForDisplay('Escape', 'mac')).toBe('Esc');
      expect(formatKeyForDisplay('Escape', 'other')).toBe('Esc');
    });

    it('formats Backspace key', () => {
      expect(formatKeyForDisplay('Backspace', 'mac')).toBe('\u232B');
      expect(formatKeyForDisplay('Backspace', 'other')).toBe('Backspace');
    });

    it('formats Delete key', () => {
      expect(formatKeyForDisplay('Delete', 'mac')).toBe('\u2326');
      expect(formatKeyForDisplay('Delete', 'other')).toBe('Del');
    });

    it('formats arrow keys', () => {
      expect(formatKeyForDisplay('ArrowUp', 'mac')).toBe('\u2191');
      expect(formatKeyForDisplay('ArrowDown', 'mac')).toBe('\u2193');
      expect(formatKeyForDisplay('ArrowLeft', 'mac')).toBe('\u2190');
      expect(formatKeyForDisplay('ArrowRight', 'mac')).toBe('\u2192');
    });

    it('formats single character keys as uppercase', () => {
      expect(formatKeyForDisplay('j', 'mac')).toBe('J');
      expect(formatKeyForDisplay('k', 'other')).toBe('K');
      expect(formatKeyForDisplay('?', 'mac')).toBe('?');
    });

    it('returns special characters as-is', () => {
      expect(formatKeyForDisplay('/', 'mac')).toBe('/');
      expect(formatKeyForDisplay('?', 'mac')).toBe('?');
    });
  });

  describe('getDisplayCombo', () => {
    it('returns keys for simple combo', () => {
      const combo = { keys: ['j'] };
      expect(getDisplayCombo(combo, 'mac')).toEqual(['j']);
    });

    it('returns keys for chord combo', () => {
      const combo = { keys: ['Cmd', 'K'] };
      expect(getDisplayCombo(combo, 'mac')).toEqual(['Cmd', 'K']);
    });

    it('converts Cmd to Ctrl on Windows when specified', () => {
      const combo = { keys: ['Cmd', 'K'], displayKeys: ['Cmd', 'K'] };
      const result = getDisplayCombo(combo, 'other');
      expect(result).toEqual(['Ctrl', 'K']);
    });
  });
});
