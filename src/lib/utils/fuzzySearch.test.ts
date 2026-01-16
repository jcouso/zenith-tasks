// src/lib/utils/fuzzySearch.test.ts

import { describe, it, expect } from 'vitest';
import { fuzzyMatch, fuzzySearch, highlightMatches } from './fuzzySearch';

describe('fuzzyMatch', () => {
  describe('basic matching', () => {
    it('returns null for non-matching strings', () => {
      expect(fuzzyMatch('xyz', 'inbox')).toBeNull();
      expect(fuzzyMatch('abc', 'def')).toBeNull();
      expect(fuzzyMatch('hello', 'world')).toBeNull();
    });

    it('returns null for empty query', () => {
      expect(fuzzyMatch('', 'inbox')).toBeNull();
    });

    it('returns null for empty text', () => {
      expect(fuzzyMatch('in', '')).toBeNull();
    });

    it('matches exact strings', () => {
      const result = fuzzyMatch('inbox', 'inbox');
      expect(result).not.toBeNull();
      expect(result!.matches).toEqual([0, 1, 2, 3, 4]);
    });

    it('matches partial strings', () => {
      const result = fuzzyMatch('in', 'inbox');
      expect(result).not.toBeNull();
      expect(result!.matches).toEqual([0, 1]);
    });

    it('matches characters in order', () => {
      const result = fuzzyMatch('ibx', 'inbox');
      expect(result).not.toBeNull();
      expect(result!.matches).toEqual([0, 2, 4]);
    });
  });

  describe('scoring - exact matches highest', () => {
    it('scores exact matches highest', () => {
      const exact = fuzzyMatch('inbox', 'inbox');
      const partial = fuzzyMatch('inbox', 'inbox tasks');
      const scattered = fuzzyMatch('inbox', 'in my box');

      expect(exact).not.toBeNull();
      expect(partial).not.toBeNull();
      expect(scattered).not.toBeNull();

      // Exact match should score highest
      expect(exact!.score).toBeGreaterThan(partial!.score);
      expect(exact!.score).toBeGreaterThan(scattered!.score);
    });
  });

  describe('scoring - prefix matches higher than mid-string', () => {
    it('scores prefix matches higher than mid-string matches', () => {
      const prefix = fuzzyMatch('in', 'inbox');
      const midString = fuzzyMatch('in', 'toInbox');

      expect(prefix).not.toBeNull();
      expect(midString).not.toBeNull();

      // Prefix match should score higher
      expect(prefix!.score).toBeGreaterThan(midString!.score);
    });
  });

  describe('scoring - consecutive matches higher', () => {
    it('scores consecutive character matches higher', () => {
      const consecutive = fuzzyMatch('abc', 'abc');
      const scattered = fuzzyMatch('abc', 'aXbXc');

      expect(consecutive).not.toBeNull();
      expect(scattered).not.toBeNull();

      // Consecutive should score higher
      expect(consecutive!.score).toBeGreaterThan(scattered!.score);
    });

    it('scores longer consecutive runs higher', () => {
      const longer = fuzzyMatch('abcd', 'abcdXYZ');
      const shorter = fuzzyMatch('abcd', 'abXcdZ');

      expect(longer).not.toBeNull();
      expect(shorter).not.toBeNull();

      expect(longer!.score).toBeGreaterThan(shorter!.score);
    });
  });

  describe('case insensitivity', () => {
    it('is case-insensitive', () => {
      const lower = fuzzyMatch('inbox', 'INBOX');
      const upper = fuzzyMatch('INBOX', 'inbox');
      const mixed = fuzzyMatch('InBoX', 'iNbOx');

      expect(lower).not.toBeNull();
      expect(upper).not.toBeNull();
      expect(mixed).not.toBeNull();

      // All should match
      expect(lower!.matches).toEqual([0, 1, 2, 3, 4]);
      expect(upper!.matches).toEqual([0, 1, 2, 3, 4]);
      expect(mixed!.matches).toEqual([0, 1, 2, 3, 4]);
    });

    it('gives slight bonus for case matches', () => {
      const caseMatch = fuzzyMatch('Inbox', 'Inbox');
      const caseMismatch = fuzzyMatch('inbox', 'INBOX');

      expect(caseMatch).not.toBeNull();
      expect(caseMismatch).not.toBeNull();

      // Case match should score slightly higher
      expect(caseMatch!.score).toBeGreaterThan(caseMismatch!.score);
    });
  });

  describe('match indices', () => {
    it('returns correct match indices', () => {
      const result = fuzzyMatch('tog', 'toggle');
      expect(result).not.toBeNull();
      expect(result!.matches).toEqual([0, 1, 2]);
    });

    it('returns correct indices for scattered matches', () => {
      const result = fuzzyMatch('gti', 'Go to Inbox');
      expect(result).not.toBeNull();
      // g matches 'G' at 0, t matches 't' at 3, i matches 'I' at 6
      expect(result!.matches).toEqual([0, 3, 6]);
    });

    it('handles word boundaries correctly', () => {
      const result = fuzzyMatch('dm', 'dark mode');
      expect(result).not.toBeNull();
      // d at 0, m at 5 (start of 'mode')
      expect(result!.matches).toEqual([0, 5]);
    });
  });

  describe('word boundary scoring', () => {
    it('gives bonus for matching at word start', () => {
      const wordStart = fuzzyMatch('dm', 'dark mode');
      const midWord = fuzzyMatch('dm', 'adam');

      expect(wordStart).not.toBeNull();
      expect(midWord).not.toBeNull();

      // Word start match should score higher
      expect(wordStart!.score).toBeGreaterThan(midWord!.score);
    });

    it('gives bonus for camelCase boundaries', () => {
      const camelCase = fuzzyMatch('tD', 'toggleDarkMode');
      const midWord = fuzzyMatch('td', 'standard');

      expect(camelCase).not.toBeNull();
      expect(midWord).not.toBeNull();

      // camelCase match should score higher
      expect(camelCase!.score).toBeGreaterThan(midWord!.score);
    });
  });
});

describe('fuzzySearch', () => {
  interface TestItem {
    id: string;
    label: string;
  }

  const items: TestItem[] = [
    { id: '1', label: 'Go to Inbox' },
    { id: '2', label: 'Go to Today' },
    { id: '3', label: 'Go to Upcoming' },
    { id: '4', label: 'Toggle Dark Mode' },
    { id: '5', label: 'Show Keyboard Shortcuts' },
  ];

  const getLabel = (item: TestItem) => item.label;

  describe('basic functionality', () => {
    it('returns empty array for empty query', () => {
      const results = fuzzySearch('', items, getLabel);
      expect(results).toEqual([]);
    });

    it('returns empty array for empty items array', () => {
      const results = fuzzySearch('inbox', [], getLabel);
      expect(results).toEqual([]);
    });

    it('filters out non-matching items', () => {
      const results = fuzzySearch('xyz', items, getLabel);
      expect(results).toHaveLength(0);
    });

    it('returns matching items', () => {
      const results = fuzzySearch('inbox', items, getLabel);
      expect(results).toHaveLength(1);
      expect(results[0]?.item.id).toBe('1');
    });
  });

  describe('sorting', () => {
    it('sorts results by score descending', () => {
      // 'go' should match all 'Go to X' items but with different scores
      const results = fuzzySearch('go', items, getLabel);

      expect(results.length).toBeGreaterThan(1);

      // Verify descending order
      for (let i = 1; i < results.length; i++) {
        const prev = results[i - 1];
        const curr = results[i];
        if (prev && curr) {
          expect(prev.score).toBeGreaterThanOrEqual(curr.score);
        }
      }
    });

    it('returns exact matches first', () => {
      const results = fuzzySearch('Go to Inbox', items, getLabel);
      expect(results).toHaveLength(1);
      expect(results[0]?.item.label).toBe('Go to Inbox');
    });
  });

  describe('result structure', () => {
    it('includes item, score, and matches in results', () => {
      const results = fuzzySearch('dark', items, getLabel);

      expect(results).toHaveLength(1);
      const result = results[0];
      expect(result).toBeDefined();
      expect(result).toHaveProperty('item');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('matches');

      expect(result?.item.id).toBe('4');
      expect(typeof result?.score).toBe('number');
      expect(Array.isArray(result?.matches)).toBe(true);
    });
  });

  describe('multiple matches', () => {
    it('returns multiple matching items', () => {
      const results = fuzzySearch('to', items, getLabel);

      // Should match "Go to Inbox", "Go to Today", "Go to Upcoming"
      expect(results.length).toBeGreaterThanOrEqual(3);
    });

    it('preserves all match indices', () => {
      const results = fuzzySearch('kbd', items, getLabel);

      // Should match "Show Keyboard Shortcuts"
      expect(results).toHaveLength(1);
      expect(results[0]?.matches.length).toBe(3);
    });
  });
});

describe('highlightMatches', () => {
  it('returns single segment for empty matches', () => {
    const segments = highlightMatches('hello', []);
    expect(segments).toEqual([{ text: 'hello', isMatch: false }]);
  });

  it('highlights matched characters', () => {
    const segments = highlightMatches('inbox', [0, 1]);
    expect(segments).toEqual([
      { text: 'in', isMatch: true },
      { text: 'box', isMatch: false },
    ]);
  });

  it('handles scattered matches', () => {
    const segments = highlightMatches('abcdef', [0, 2, 4]);
    expect(segments).toEqual([
      { text: 'a', isMatch: true },
      { text: 'b', isMatch: false },
      { text: 'c', isMatch: true },
      { text: 'd', isMatch: false },
      { text: 'e', isMatch: true },
      { text: 'f', isMatch: false },
    ]);
  });

  it('handles all characters matched', () => {
    const segments = highlightMatches('abc', [0, 1, 2]);
    expect(segments).toEqual([{ text: 'abc', isMatch: true }]);
  });

  it('handles match at end', () => {
    const segments = highlightMatches('hello', [4]);
    expect(segments).toEqual([
      { text: 'hell', isMatch: false },
      { text: 'o', isMatch: true },
    ]);
  });

  it('handles consecutive matches in middle', () => {
    const segments = highlightMatches('abcdef', [2, 3]);
    expect(segments).toEqual([
      { text: 'ab', isMatch: false },
      { text: 'cd', isMatch: true },
      { text: 'ef', isMatch: false },
    ]);
  });
});
