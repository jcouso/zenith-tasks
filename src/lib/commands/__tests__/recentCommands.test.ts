// src/lib/commands/__tests__/recentCommands.test.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getRecentCommandIds,
  addRecentCommandId,
  clearRecentCommands,
  MAX_RECENT,
} from '../recentCommands';

describe('recentCommands', () => {
  // Mock localStorage
  let mockStorage: Record<string, string> = {};

  beforeEach(() => {
    // Clear mock storage
    mockStorage = {};

    // Setup localStorage mock
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key) => mockStorage[key] ?? null);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
      mockStorage[key] = value;
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation((key) => {
      mockStorage = Object.fromEntries(Object.entries(mockStorage).filter(([k]) => k !== key));
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getRecentCommandIds', () => {
    it('returns empty array when storage is empty', () => {
      expect(getRecentCommandIds()).toEqual([]);
    });

    it('returns empty array when storage has invalid JSON', () => {
      mockStorage['commandPalette:recent'] = 'not valid json';
      expect(getRecentCommandIds()).toEqual([]);
    });

    it('returns empty array when storage is not an array', () => {
      mockStorage['commandPalette:recent'] = JSON.stringify({ id: 'test' });
      expect(getRecentCommandIds()).toEqual([]);
    });

    it('returns empty array when entries have invalid shape', () => {
      mockStorage['commandPalette:recent'] = JSON.stringify([
        { notId: 'test', timestamp: 123 },
        { id: 123, timestamp: 456 }, // id should be string
      ]);
      expect(getRecentCommandIds()).toEqual([]);
    });

    it('returns command IDs sorted by timestamp descending', () => {
      mockStorage['commandPalette:recent'] = JSON.stringify([
        { id: 'older', timestamp: 1000 },
        { id: 'newest', timestamp: 3000 },
        { id: 'middle', timestamp: 2000 },
      ]);

      const ids = getRecentCommandIds();
      expect(ids).toEqual(['newest', 'middle', 'older']);
    });

    it('returns empty array when localStorage throws', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage error');
      });

      expect(getRecentCommandIds()).toEqual([]);
    });

    it('limits results to MAX_RECENT', () => {
      const entries = Array.from({ length: MAX_RECENT + 5 }, (_, i) => ({
        id: `cmd-${String(i)}`,
        timestamp: i * 1000,
      }));
      mockStorage['commandPalette:recent'] = JSON.stringify(entries);

      const ids = getRecentCommandIds();
      expect(ids.length).toBe(MAX_RECENT);
    });
  });

  describe('addRecentCommandId', () => {
    it('persists command ID to storage', () => {
      addRecentCommandId('test-command');

      const rawStored = mockStorage['commandPalette:recent'];
      expect(rawStored).toBeDefined();
      const stored = JSON.parse(rawStored ?? '[]') as {
        id: string;
        timestamp: number;
      }[];
      expect(stored).toHaveLength(1);
      expect(stored[0]?.id).toBe('test-command');
      expect(typeof stored[0]?.timestamp).toBe('number');
    });

    it('deduplicates entries (moves existing to front)', () => {
      // Add initial entries
      addRecentCommandId('cmd-1');
      addRecentCommandId('cmd-2');
      addRecentCommandId('cmd-3');

      // Re-add cmd-1
      addRecentCommandId('cmd-1');

      const ids = getRecentCommandIds();

      // cmd-1 should be first (most recent)
      expect(ids[0]).toBe('cmd-1');
      // Should not have duplicates
      expect(ids.filter((id) => id === 'cmd-1').length).toBe(1);
    });

    it('limits to MAX_RECENT entries', () => {
      // Add more than MAX_RECENT commands
      for (let i = 0; i < MAX_RECENT + 5; i++) {
        addRecentCommandId(`cmd-${String(i)}`);
      }

      const ids = getRecentCommandIds();
      expect(ids.length).toBe(MAX_RECENT);
    });

    it('handles localStorage quota exceeded gracefully', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('QuotaExceededError');
      });

      // Should not throw
      expect(() => addRecentCommandId('test-command')).not.toThrow();
    });

    it('handles localStorage access error gracefully', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage access denied');
      });

      // Should not throw
      expect(() => addRecentCommandId('test-command')).not.toThrow();
    });
  });

  describe('clearRecentCommands', () => {
    it('removes recent commands from storage', () => {
      addRecentCommandId('test-command');
      expect(getRecentCommandIds()).toHaveLength(1);

      clearRecentCommands();

      expect(getRecentCommandIds()).toEqual([]);
    });

    it('handles localStorage access error gracefully', () => {
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
        throw new Error('Storage error');
      });

      // Should not throw
      expect(() => clearRecentCommands()).not.toThrow();
    });
  });

  describe('MAX_RECENT', () => {
    it('is exported and is a positive number', () => {
      expect(typeof MAX_RECENT).toBe('number');
      expect(MAX_RECENT).toBeGreaterThan(0);
    });
  });
});
