// src/lib/nlp/extractors.ts
// Extractors that operate on the token stream to extract entities

import type { Token, Span, Priority, ExtractionResult, ParsedInput } from './types';
import { PRIORITY_MAP, getPriorityCategory } from './patterns';
import { tokenize } from './tokenizer';

/**
 * Extract all tags from a token stream
 *
 * Tags are deduplicated case-insensitively, with the first occurrence's
 * case being preserved.
 *
 * @param tokens - Token stream from tokenize()
 * @returns Extraction result with unique tags and their spans
 */
export function extractTags(tokens: Token[]): ExtractionResult<string[]> {
  const tagTokens = tokens.filter((t) => t.type === 'tag');

  // Track seen tags (lowercase) for deduplication
  const seenLower = new Set<string>();
  const uniqueTags: string[] = [];
  const spans: Span[] = [];

  for (const token of tagTokens) {
    const lowerValue = token.value.toLowerCase();
    if (!seenLower.has(lowerValue)) {
      seenLower.add(lowerValue);
      uniqueTags.push(token.value); // Preserve original case
      spans.push(token.span);
    }
  }

  return { value: uniqueTags, spans };
}

/**
 * Extract the first project from a token stream
 *
 * Only the first project mention is extracted; additional projects are ignored.
 *
 * @param tokens - Token stream from tokenize()
 * @returns Extraction result with project name or null
 */
export function extractProject(tokens: Token[]): ExtractionResult<string | null> {
  const projectToken = tokens.find((t) => t.type === 'project');

  if (!projectToken) {
    return { value: null, spans: [] };
  }

  return {
    value: projectToken.value,
    spans: [projectToken.span],
  };
}

/**
 * Extract priority from a token stream
 *
 * Priority resolution follows these rules:
 * 1. Explicit markers (p1-p4) have highest precedence
 * 2. Bang markers (!!, !) have medium precedence
 * 3. Keywords (urgent, high, etc.) have lowest precedence
 * 4. Within the same precedence category, leftmost wins
 *
 * @param tokens - Token stream from tokenize()
 * @returns Extraction result with resolved priority or null
 */
export function extractPriority(tokens: Token[]): ExtractionResult<Priority | null> {
  const priorityTokens = tokens.filter((t) => t.type === 'priority');

  if (priorityTokens.length === 0) {
    return { value: null, spans: [] };
  }

  // Sort by precedence category, then by position (leftmost)
  const sorted = [...priorityTokens].sort((a, b) => {
    const catA = getPriorityCategory(a.value);
    const catB = getPriorityCategory(b.value);

    // Lower category number = higher precedence
    if (catA !== catB) {
      return catA - catB;
    }

    // Same category: leftmost wins
    return a.span.start - b.span.start;
  });

  const winningToken = sorted[0];
  if (!winningToken) {
    return { value: null, spans: [] };
  }
  const priority = PRIORITY_MAP[winningToken.value.toLowerCase()] ?? null;

  return {
    value: priority,
    spans: [winningToken.span],
  };
}

/**
 * Remove extracted spans from text and normalize whitespace
 *
 * @param input - Original input string
 * @param spans - Spans to remove
 * @returns Cleaned text with normalized whitespace
 */
function removeSpansAndNormalize(input: string, spans: Span[]): string {
  if (spans.length === 0) {
    return input.trim().replace(/\s+/g, ' ');
  }

  // Sort spans by start position
  const sortedSpans = [...spans].sort((a, b) => a.start - b.start);

  // Build result by collecting text between spans
  const parts: string[] = [];
  let lastEnd = 0;

  for (const span of sortedSpans) {
    if (span.start > lastEnd) {
      parts.push(input.substring(lastEnd, span.start));
    }
    lastEnd = Math.max(lastEnd, span.end);
  }

  // Add any remaining text after the last span
  if (lastEnd < input.length) {
    parts.push(input.substring(lastEnd));
  }

  // Join and normalize whitespace
  return parts.join('').trim().replace(/\s+/g, ' ');
}

/**
 * Parse natural language input into structured task data
 *
 * This is the main entry point for NLP parsing. It tokenizes the input,
 * runs all extractors, and produces a complete ParsedInput result.
 *
 * @param input - Natural language input string
 * @returns ParsedInput with extracted entities and cleaned text
 *
 * @example
 * ```ts
 * const result = parseTaskInput("Buy milk #groceries @home p1");
 * // result.text === "Buy milk"
 * // result.tags === ["groceries"]
 * // result.project === "home"
 * // result.priority === "p1"
 * ```
 */
export function parseTaskInput(input: string): ParsedInput {
  // Handle empty/whitespace-only input
  if (!input || input.trim().length === 0) {
    return {
      text: '',
      tags: [],
      project: null,
      priority: null,
      tokens: [],
    };
  }

  // Tokenize once
  const tokens = tokenize(input);

  // Run all extractors
  const tagsResult = extractTags(tokens);
  const projectResult = extractProject(tokens);
  const priorityResult = extractPriority(tokens);

  // Collect all spans that were extracted
  const allSpans: Span[] = [...tagsResult.spans, ...projectResult.spans, ...priorityResult.spans];

  // Compute remaining text by removing all extracted spans
  const text = removeSpansAndNormalize(input, allSpans);

  return {
    text,
    tags: tagsResult.value,
    project: projectResult.value,
    priority: priorityResult.value,
    tokens,
  };
}
