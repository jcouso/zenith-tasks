// src/lib/utils/search.ts

import type { Task } from '@/types';

/**
 * Segment of text with match information for highlighting.
 */
export interface HighlightSegment {
  text: string;
  isMatch: boolean;
}

/**
 * Search result containing matched task and scoring metadata.
 */
export interface SearchResult {
  task: Task;
  score: number;
  matchedFields: ('title' | 'description' | 'notes')[];
}

/**
 * Search results with pagination metadata.
 */
export interface SearchResultsWithMeta {
  results: SearchResult[];
  totalMatches: number;
}

/**
 * Escapes special regex characters in a string.
 * Prevents regex injection when building patterns from user input.
 *
 * @param str - The string to escape
 * @returns The escaped string safe for use in regex
 */
export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalizes text for search comparison.
 * Converts to lowercase, trims whitespace, and collapses multiple spaces.
 *
 * @param text - The text to normalize (handles null/undefined)
 * @returns Normalized text string
 */
export function normalizeText(text: string | null | undefined): string {
  if (text == null) return '';
  return text.toLowerCase().trim().replace(/\s+/g, ' ');
}

/**
 * Tokenizes a search query into individual search terms.
 * Normalizes the query and splits on whitespace.
 *
 * @param query - The search query to tokenize
 * @returns Array of normalized tokens
 */
export function tokenizeQuery(query: string): string[] {
  const normalized = normalizeText(query);
  if (!normalized) return [];
  return normalized.split(' ').filter(Boolean);
}

/**
 * Checks if all tokens appear in the normalized text.
 * Implements AND semantics - all tokens must match.
 *
 * @param normalizedText - Pre-normalized text to search in
 * @param tokens - Array of search tokens (already normalized)
 * @returns true if all tokens are found in the text
 */
export function textMatchesTokens(normalizedText: string, tokens: string[]): boolean {
  if (tokens.length === 0) return false;
  return tokens.every((token) => normalizedText.includes(token));
}

/**
 * Scores a match based on token positions and field weight.
 * Higher scores indicate better matches (earlier position, all tokens present).
 *
 * @param normalizedText - Pre-normalized text to score
 * @param tokens - Array of search tokens
 * @param weight - Field weight multiplier (title=3, description=2, notes=1)
 * @returns Score (0 if no match, higher is better)
 */
export function scoreField(normalizedText: string, tokens: string[], weight: number): number {
  if (!normalizedText || tokens.length === 0) return 0;
  if (!textMatchesTokens(normalizedText, tokens)) return 0;

  // Base score for matching
  let score = weight * 10;

  // Position bonus: earlier matches score higher
  for (const token of tokens) {
    const pos = normalizedText.indexOf(token);
    if (pos !== -1) {
      // Bonus inversely proportional to position (max 5 points per token)
      score += Math.max(0, 5 - Math.floor(pos / 20));
    }
  }

  return score;
}

/**
 * Generates highlight segments for text based on search tokens.
 * Only call this for visible/rendered results to avoid unnecessary computation.
 *
 * @param text - Original text to highlight
 * @param tokens - Search tokens to highlight
 * @returns Array of segments with match information
 */
export function highlightField(text: string, tokens: string[]): HighlightSegment[] {
  if (!text || tokens.length === 0) {
    return text ? [{ text, isMatch: false }] : [];
  }

  // Build regex pattern from escaped tokens
  const escapedTokens = tokens.map(escapeRegExp);
  const pattern = new RegExp(`(${escapedTokens.join('|')})`, 'gi');

  const segments: HighlightSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    // Add non-matching segment before this match
    if (match.index > lastIndex) {
      segments.push({
        text: text.slice(lastIndex, match.index),
        isMatch: false,
      });
    }

    // Add matching segment
    segments.push({
      text: match[0],
      isMatch: true,
    });

    lastIndex = pattern.lastIndex;
  }

  // Add remaining non-matching text
  if (lastIndex < text.length) {
    segments.push({
      text: text.slice(lastIndex),
      isMatch: false,
    });
  }

  return segments.length > 0 ? segments : [{ text, isMatch: false }];
}

/**
 * Generates a preview excerpt around the first match in text.
 * Used for showing context in search results.
 *
 * @param text - Full text to extract preview from
 * @param tokens - Search tokens to find
 * @param maxLength - Maximum preview length (default 100)
 * @returns Preview string with ellipsis if truncated
 */
export function getMatchPreview(text: string, tokens: string[], maxLength = 100): string {
  if (!text) return '';
  if (tokens.length === 0) {
    return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
  }

  const normalized = normalizeText(text);

  // Find the first matching token position
  for (const token of tokens) {
    const idx = normalized.indexOf(token);
    if (idx !== -1) {
      // Calculate window around match
      const contextBefore = 30;
      const contextAfter = 70;
      const start = Math.max(0, idx - contextBefore);
      const end = Math.min(text.length, idx + token.length + contextAfter);

      const prefix = start > 0 ? '...' : '';
      const suffix = end < text.length ? '...' : '';

      return prefix + text.slice(start, end) + suffix;
    }
  }

  // No match found, return truncated text
  return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
}

/**
 * Main search function - searches tasks by title, description, and notes.
 * Returns all matching results sorted by score with pagination support.
 *
 * Implementation notes:
 * - Uses token-based AND semantics (all query terms must appear)
 * - Scoring weights: title (3x) > description (2x) > notes (1x)
 * - Excludes archived tasks by default
 * - Full scan for correct ranking, then limits results
 *
 * @param tasks - Array of tasks to search
 * @param query - Search query string
 * @param options - Search options (limit defaults to 50)
 * @returns Search results with total match count
 */
export function searchTasks(
  tasks: Task[],
  query: string,
  options: { limit?: number } = {}
): SearchResultsWithMeta {
  const { limit = 50 } = options;

  const tokens = tokenizeQuery(query);

  // Empty query returns empty results
  if (tokens.length === 0) {
    return { results: [], totalMatches: 0 };
  }

  const scoredResults: SearchResult[] = [];

  for (const task of tasks) {
    // Skip archived tasks
    if (task.status === 'archived') continue;

    // Normalize searchable fields
    const titleNorm = normalizeText(task.title);
    const descNorm = normalizeText(task.description);
    const notesContent = task.notes.map((n) => n.content).join(' ');
    const notesNorm = normalizeText(notesContent);

    // Calculate scores for each field
    const titleScore = scoreField(titleNorm, tokens, 3);
    const descScore = scoreField(descNorm, tokens, 2);
    const notesScore = scoreField(notesNorm, tokens, 1);

    // Track which fields matched
    const matchedFields: ('title' | 'description' | 'notes')[] = [];
    if (titleScore > 0) matchedFields.push('title');
    if (descScore > 0) matchedFields.push('description');
    if (notesScore > 0) matchedFields.push('notes');

    // If at least one field matches, include in results
    const totalScore = titleScore + descScore + notesScore;
    if (totalScore > 0) {
      scoredResults.push({
        task,
        score: totalScore,
        matchedFields,
      });
    }
  }

  // Sort by score descending
  scoredResults.sort((a, b) => b.score - a.score);

  return {
    results: scoredResults.slice(0, limit),
    totalMatches: scoredResults.length,
  };
}
