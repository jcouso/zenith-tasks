// src/lib/utils/fuzzySearch.ts

/**
 * Result of a fuzzy match operation.
 */
export interface FuzzyMatchResult {
  /** Score representing match quality (higher = better) */
  score: number;
  /** UTF-16 code unit indices of matched characters in the text */
  matches: number[];
}

/**
 * Result of a fuzzy search operation on an item.
 */
export interface FuzzySearchResult<T> {
  /** The original item that matched */
  item: T;
  /** Score representing match quality (higher = better) */
  score: number;
  /** UTF-16 code unit indices of matched characters */
  matches: number[];
}

/**
 * Performs fuzzy matching of a query string against a text string.
 *
 * Scoring factors:
 * - Consecutive matches: bonus for matching characters in sequence
 * - Word start: bonus for matching at the start of words
 * - Prefix: bonus for matching from the beginning of text
 * - Case match: small bonus for matching case
 * - Length penalty: slight penalty for longer texts to prefer shorter matches
 *
 * @param query - The search query (case-insensitive)
 * @param text - The text to match against
 * @returns FuzzyMatchResult if query matches text, null otherwise
 */
export function fuzzyMatch(query: string, text: string): FuzzyMatchResult | null {
  if (query.length === 0) {
    return null;
  }

  if (text.length === 0) {
    return null;
  }

  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();

  // Try to find all query characters in order within text
  const matches: number[] = [];
  let queryIndex = 0;
  let score = 0;
  let consecutiveBonus = 0;
  let prevMatchIndex = -2; // -2 so first match isn't considered consecutive

  for (let textIndex = 0; textIndex < text.length && queryIndex < query.length; textIndex++) {
    if (textLower[textIndex] === queryLower[queryIndex]) {
      matches.push(textIndex);

      // Base score for each match
      let matchScore = 1;

      // Consecutive match bonus (characters in sequence)
      if (textIndex === prevMatchIndex + 1) {
        consecutiveBonus += 1;
        matchScore += consecutiveBonus * 2;
      } else {
        consecutiveBonus = 0;
      }

      // Word start bonus (after space, hyphen, underscore, or at beginning)
      if (textIndex === 0) {
        matchScore += 10; // Strong prefix bonus
      } else {
        const prevChar = text[textIndex - 1];
        const currentChar = text[textIndex];
        if (prevChar === ' ' || prevChar === '-' || prevChar === '_') {
          matchScore += 5; // Word boundary bonus
        } else if (
          prevChar !== undefined &&
          currentChar !== undefined &&
          prevChar === prevChar.toLowerCase() &&
          currentChar === currentChar.toUpperCase() &&
          currentChar !== currentChar.toLowerCase()
        ) {
          // camelCase boundary (lowercase followed by uppercase letter)
          matchScore += 5;
        }
      }

      // Case match bonus
      if (query[queryIndex] === text[textIndex]) {
        matchScore += 0.5;
      }

      score += matchScore;
      prevMatchIndex = textIndex;
      queryIndex++;
    }
  }

  // All query characters must be found
  if (queryIndex !== query.length) {
    return null;
  }

  // Length penalty (prefer shorter matches)
  const lengthPenalty = Math.max(0, (text.length - query.length) * 0.1);
  score = Math.max(0, score - lengthPenalty);

  // Exact match bonus
  if (textLower === queryLower) {
    score += 50;
  }

  return { score, matches };
}

/**
 * Performs fuzzy search across an array of items.
 *
 * @param query - The search query
 * @param items - Array of items to search
 * @param getSearchText - Function to extract searchable text from an item
 * @returns Array of matching items with scores, sorted by score descending
 */
export function fuzzySearch<T>(
  query: string,
  items: T[],
  getSearchText: (item: T) => string
): FuzzySearchResult<T>[] {
  // Empty query returns empty array (caller handles showing recent/all commands)
  if (query.length === 0) {
    return [];
  }

  if (items.length === 0) {
    return [];
  }

  const results: FuzzySearchResult<T>[] = [];

  for (const item of items) {
    const text = getSearchText(item);
    const match = fuzzyMatch(query, text);

    if (match) {
      results.push({
        item,
        score: match.score,
        matches: match.matches,
      });
    }
  }

  // Sort by score descending (higher score = better match)
  results.sort((a, b) => b.score - a.score);

  return results;
}

/**
 * Highlights matched characters in a text by splitting into segments.
 * Useful for rendering highlighted text in UI.
 *
 * @param text - The original text
 * @param matches - Array of matched character indices
 * @returns Array of segments with highlight flag
 */
export interface HighlightSegment {
  text: string;
  isMatch: boolean;
}

export function highlightMatches(text: string, matches: number[]): HighlightSegment[] {
  if (matches.length === 0) {
    return [{ text, isMatch: false }];
  }

  const segments: HighlightSegment[] = [];
  const matchSet = new Set(matches);
  let currentSegment = '';
  let currentIsMatch = matchSet.has(0);

  for (let i = 0; i < text.length; i++) {
    const isMatch = matchSet.has(i);

    if (isMatch !== currentIsMatch) {
      if (currentSegment) {
        segments.push({ text: currentSegment, isMatch: currentIsMatch });
      }
      currentSegment = text[i] ?? '';
      currentIsMatch = isMatch;
    } else {
      currentSegment += text[i] ?? '';
    }
  }

  if (currentSegment) {
    segments.push({ text: currentSegment, isMatch: currentIsMatch });
  }

  return segments;
}
