// src/lib/nlp/parser.ts
// NLP Integration Module - Combines all NLP parsers into a unified API

import type { RecurrenceRule } from '@/types';
import type { Span, Priority } from './types';
import { tokenize } from './tokenizer';
import { extractPriority } from './extractors';
import { parseDateExpression } from './dateParser';
import { parseTime } from './timeParser';
import { extractRecurrence } from './recurrenceParser';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * Issue codes for parsing diagnostics
 */
export type ParseIssueCode =
  | 'time_without_date'
  | 'input_truncated'
  | 'extractor_error'
  | 'invalid_input';

/**
 * Represents an issue encountered during parsing
 * Used for diagnostics and debugging, not for error handling
 */
export interface ParseIssue {
  /** Machine-readable issue code */
  code: ParseIssueCode;
  /** Human-readable description */
  message: string;
  /** Optional span where the issue occurred */
  span?: Span;
}

/**
 * Context passed to extractors for consistent behavior
 */
export interface ExtractorContext {
  /** Original input string (unmodified) */
  input: string;
  /** Reference date for relative date parsing */
  referenceDate: Date;
}

/**
 * Result from an individual extractor
 */
export interface ExtractionResult<T> {
  /** Extracted data, or null if nothing found */
  data: T | null;
  /** Spans in the original input that were matched */
  spans: Span[];
  /** Any issues encountered during extraction */
  issues: ParseIssue[];
}

/**
 * Stable extractor interface for composability
 * Lower priority number = higher precedence in conflict resolution
 */
export interface Extractor<T> {
  /** Unique name for debugging */
  name: string;
  /** Priority for conflict resolution (lower = higher precedence) */
  priority: number;
  /** Extract data from input context */
  extract(ctx: ExtractorContext): ExtractionResult<T>;
}

/**
 * Complete result of parsing natural language input
 */
export interface NLPParseResult {
  /** Remaining text after extracting all entities (the task title) */
  title: string;
  /** Extracted tags (without # prefix) */
  tags: string[];
  /** Extracted project (without @ prefix) */
  project: string | null;
  /** Extracted priority */
  priority: Priority | null;
  /** Due date in ISO format (YYYY-MM-DD) */
  dueDate: string | null;
  /** Due time in HH:mm format (only set if dueDate or recurrence is present) */
  dueTime: string | null;
  /** Parsed recurrence rule */
  recurrence: RecurrenceRule | null;
  /** Issues encountered during parsing (for diagnostics) */
  issues: ParseIssue[];
}

/**
 * Options for parseNaturalLanguage
 */
export interface ParseNaturalLanguageOptions {
  /** Reference date for relative date parsing (defaults to current date) */
  referenceDate?: Date;
  /** Maximum input length before truncation (default: 1000) */
  maxLength?: number;
}

// ============================================================================
// Constants
// ============================================================================

/** Default maximum input length to prevent performance issues */
const DEFAULT_MAX_LENGTH = 1000;

// ============================================================================
// Span Utilities
// ============================================================================

/**
 * Check if two spans overlap
 */
function spansOverlap(a: Span, b: Span): boolean {
  return a.start < b.end && b.start < a.end;
}

/**
 * Tagged span for conflict resolution
 */
interface TaggedSpan {
  span: Span;
  priority: number;
  extractorName: string;
}

/**
 * Resolve conflicts between overlapping spans using priority rules
 *
 * Rules:
 * 1. Lower priority number wins (higher precedence)
 * 2. Same priority: longer span wins
 * 3. Same priority and length: leftmost wins
 *
 * @param extractions - Array of extractions with priority and spans
 * @returns Non-overlapping spans sorted by start position
 */
export function resolveSpanConflicts(
  extractions: { priority: number; spans: Span[]; extractorName: string }[]
): Span[] {
  // Collect all spans with their priority
  const allTaggedSpans: TaggedSpan[] = [];
  for (const extraction of extractions) {
    for (const span of extraction.spans) {
      allTaggedSpans.push({
        span,
        priority: extraction.priority,
        extractorName: extraction.extractorName,
      });
    }
  }

  // Sort by: priority (ascending), then span length (descending), then start index (ascending)
  allTaggedSpans.sort((a, b) => {
    // Priority: lower number = higher precedence
    if (a.priority !== b.priority) {
      return a.priority - b.priority;
    }
    // Length: longer span wins
    const lenA = a.span.end - a.span.start;
    const lenB = b.span.end - b.span.start;
    if (lenA !== lenB) {
      return lenB - lenA; // Descending
    }
    // Position: leftmost wins
    return a.span.start - b.span.start;
  });

  // Greedy selection: keep spans that don't overlap with already-selected spans
  const selected: Span[] = [];
  for (const tagged of allTaggedSpans) {
    const overlaps = selected.some((s) => spansOverlap(s, tagged.span));
    if (!overlaps) {
      selected.push(tagged.span);
    }
  }

  // Sort by start position for predictable removal order
  return selected.sort((a, b) => a.start - b.start);
}

/**
 * Remove spans from text and normalize whitespace
 *
 * Removes spans in descending order (from end to start) to preserve indices.
 * Normalizes whitespace: collapses multiple spaces, trims.
 *
 * @param text - Original text
 * @param spans - Spans to remove (in any order)
 * @returns Text with spans removed and whitespace normalized
 */
export function removeSpansFromText(text: string, spans: Span[]): string {
  if (spans.length === 0) {
    return text.trim().replace(/\s+/g, ' ');
  }

  // Sort spans by start index in descending order (remove from end first)
  const sortedSpans = [...spans].sort((a, b) => b.start - a.start);

  let result = text;
  for (const span of sortedSpans) {
    result = result.slice(0, span.start) + result.slice(span.end);
  }

  // Normalize whitespace: collapse multiple spaces, trim
  return result.trim().replace(/\s+/g, ' ');
}

// ============================================================================
// Extractor Wrappers
// ============================================================================

/**
 * Wrap tag extraction in the Extractor interface
 */
function createTagExtractor(): Extractor<string[]> {
  return {
    name: 'tags',
    priority: 10, // Explicit markers have highest precedence
    extract(ctx: ExtractorContext): ExtractionResult<string[]> {
      try {
        const tokens = tokenize(ctx.input);
        const tagTokens = tokens.filter((t) => t.type === 'tag');

        // Deduplicate case-insensitively, preserving first occurrence's case
        const seenLower = new Set<string>();
        const uniqueTags: string[] = [];
        const spans: Span[] = [];

        for (const token of tagTokens) {
          const lowerValue = token.value.toLowerCase();
          if (!seenLower.has(lowerValue)) {
            seenLower.add(lowerValue);
            uniqueTags.push(token.value);
            spans.push(token.span);
          }
        }

        return { data: uniqueTags.length > 0 ? uniqueTags : null, spans, issues: [] };
      } catch (error) {
        return {
          data: null,
          spans: [],
          issues: [
            {
              code: 'extractor_error',
              message: `Tag extraction failed: ${error instanceof Error ? error.message : 'unknown error'}`,
            },
          ],
        };
      }
    },
  };
}

/**
 * Wrap project extraction in the Extractor interface
 */
function createProjectExtractor(): Extractor<string> {
  return {
    name: 'project',
    priority: 10, // Explicit markers have highest precedence
    extract(ctx: ExtractorContext): ExtractionResult<string> {
      try {
        const tokens = tokenize(ctx.input);
        const projectToken = tokens.find((t) => t.type === 'project');

        if (!projectToken) {
          return { data: null, spans: [], issues: [] };
        }

        return {
          data: projectToken.value,
          spans: [projectToken.span],
          issues: [],
        };
      } catch (error) {
        return {
          data: null,
          spans: [],
          issues: [
            {
              code: 'extractor_error',
              message: `Project extraction failed: ${error instanceof Error ? error.message : 'unknown error'}`,
            },
          ],
        };
      }
    },
  };
}

/**
 * Wrap priority extraction in the Extractor interface
 */
function createPriorityExtractor(): Extractor<Priority> {
  return {
    name: 'priority',
    priority: 10, // Explicit markers have highest precedence
    extract(ctx: ExtractorContext): ExtractionResult<Priority> {
      try {
        const tokens = tokenize(ctx.input);
        const result = extractPriority(tokens);

        return {
          data: result.value,
          spans: result.spans,
          issues: [],
        };
      } catch (error) {
        return {
          data: null,
          spans: [],
          issues: [
            {
              code: 'extractor_error',
              message: `Priority extraction failed: ${error instanceof Error ? error.message : 'unknown error'}`,
            },
          ],
        };
      }
    },
  };
}

/**
 * Wrap recurrence extraction in the Extractor interface
 */
function createRecurrenceExtractor(): Extractor<RecurrenceRule> {
  return {
    name: 'recurrence',
    priority: 20, // Lower precedence than explicit markers
    extract(ctx: ExtractorContext): ExtractionResult<RecurrenceRule> {
      try {
        const result = extractRecurrence(ctx.input);

        if (!result) {
          return { data: null, spans: [], issues: [] };
        }

        return {
          data: result.rule,
          spans: [result.span],
          issues: [],
        };
      } catch (error) {
        return {
          data: null,
          spans: [],
          issues: [
            {
              code: 'extractor_error',
              message: `Recurrence extraction failed: ${error instanceof Error ? error.message : 'unknown error'}`,
            },
          ],
        };
      }
    },
  };
}

/**
 * Wrap date extraction in the Extractor interface
 */
function createDateExtractor(): Extractor<{ dueDate: string; dueTime: string | null }> {
  return {
    name: 'date',
    priority: 30, // Lower precedence than recurrence
    extract(ctx: ExtractorContext): ExtractionResult<{ dueDate: string; dueTime: string | null }> {
      try {
        const result = parseDateExpression(ctx.input, {
          referenceDate: ctx.referenceDate,
          preferFuture: true,
        });

        if (!result) {
          return { data: null, spans: [], issues: [] };
        }

        return {
          data: { dueDate: result.dueDate, dueTime: result.dueTime },
          spans: [result.span],
          issues: [],
        };
      } catch (error) {
        return {
          data: null,
          spans: [],
          issues: [
            {
              code: 'extractor_error',
              message: `Date extraction failed: ${error instanceof Error ? error.message : 'unknown error'}`,
            },
          ],
        };
      }
    },
  };
}

/**
 * Wrap time extraction in the Extractor interface
 */
function createTimeExtractor(): Extractor<string> {
  return {
    name: 'time',
    priority: 40, // Lowest precedence
    extract(ctx: ExtractorContext): ExtractionResult<string> {
      try {
        const result = parseTime(ctx.input);

        if (!result) {
          return { data: null, spans: [], issues: [] };
        }

        return {
          data: result.time,
          spans: [result.matchSpan],
          issues: [],
        };
      } catch (error) {
        return {
          data: null,
          spans: [],
          issues: [
            {
              code: 'extractor_error',
              message: `Time extraction failed: ${error instanceof Error ? error.message : 'unknown error'}`,
            },
          ],
        };
      }
    },
  };
}

// ============================================================================
// Main Parsing Function
// ============================================================================

/**
 * Check if span a contains or overlaps with span b
 */
function spanContainsOrOverlaps(a: Span, b: Span): boolean {
  return a.start <= b.start && a.end >= b.end;
}

/**
 * Parse natural language input into structured task data
 *
 * This is the unified entry point for NLP parsing. It runs all extractors
 * against the input, resolves conflicts, and produces structured task data.
 *
 * Features:
 * - Non-throwing: returns partial results with issues array for diagnostics
 * - Time gating: dueTime only set when dueDate or recurrence is present
 * - Conflict resolution: explicit markers > recurrence > date > time
 * - Performance guardrails: input length cap, linear-time extraction
 *
 * @param input - Natural language input string
 * @param options - Parsing options
 * @returns NLPParseResult with extracted entities and cleaned title
 *
 * @example
 * ```typescript
 * // Full parsing
 * parseNaturalLanguage("Buy milk tomorrow p1 #groceries")
 * // {
 * //   title: "Buy milk",
 * //   tags: ["groceries"],
 * //   priority: "p1",
 * //   dueDate: "2025-01-16",
 * //   dueTime: null,
 * //   project: null,
 * //   recurrence: null,
 * //   issues: []
 * // }
 *
 * // With time
 * parseNaturalLanguage("Call mom tomorrow at 3pm")
 * // {
 * //   title: "Call mom",
 * //   dueDate: "2025-01-16",
 * //   dueTime: "15:00",
 * //   ...
 * // }
 *
 * // Time without date (gated)
 * parseNaturalLanguage("at 3pm")
 * // {
 * //   title: "at 3pm",
 * //   dueDate: null,
 * //   dueTime: null,
 * //   issues: [{ code: "time_without_date", ... }]
 * // }
 * ```
 */
export function parseNaturalLanguage(
  input: string,
  options?: ParseNaturalLanguageOptions
): NLPParseResult {
  const issues: ParseIssue[] = [];

  // Handle empty/invalid input
  if (!input || typeof input !== 'string') {
    return {
      title: '',
      tags: [],
      project: null,
      priority: null,
      dueDate: null,
      dueTime: null,
      recurrence: null,
      issues: [{ code: 'invalid_input', message: 'Input is empty or not a string' }],
    };
  }

  // Apply max length cap
  const maxLength = options?.maxLength ?? DEFAULT_MAX_LENGTH;
  let processedInput = input;
  if (input.length > maxLength) {
    processedInput = input.slice(0, maxLength);
    issues.push({
      code: 'input_truncated',
      message: `Input truncated from ${String(input.length)} to ${String(maxLength)} characters`,
    });
  }

  // Handle whitespace-only input
  if (processedInput.trim().length === 0) {
    return {
      title: '',
      tags: [],
      project: null,
      priority: null,
      dueDate: null,
      dueTime: null,
      recurrence: null,
      issues: [],
    };
  }

  // Create context
  const referenceDate = options?.referenceDate ?? new Date();
  const ctx: ExtractorContext = {
    input: processedInput,
    referenceDate,
  };

  // Create extractors
  const tagExtractor = createTagExtractor();
  const projectExtractor = createProjectExtractor();
  const priorityExtractor = createPriorityExtractor();
  const recurrenceExtractor = createRecurrenceExtractor();
  const dateExtractor = createDateExtractor();
  const timeExtractor = createTimeExtractor();

  // Run all extractors against original input
  const tagResult = tagExtractor.extract(ctx);
  const projectResult = projectExtractor.extract(ctx);
  const priorityResult = priorityExtractor.extract(ctx);
  const recurrenceResult = recurrenceExtractor.extract(ctx);
  const dateResult = dateExtractor.extract(ctx);
  const timeResult = timeExtractor.extract(ctx);

  // Collect issues from all extractors
  issues.push(
    ...tagResult.issues,
    ...projectResult.issues,
    ...priorityResult.issues,
    ...recurrenceResult.issues,
    ...dateResult.issues,
    ...timeResult.issues
  );

  // Determine if recurrence span contains/overlaps date span
  // If so, suppress the date extraction (recurrence takes precedence for weekday references)
  let suppressDate = false;
  if (recurrenceResult.data !== null && dateResult.data !== null) {
    const recurrenceSpan = recurrenceResult.spans[0];
    const dateSpan = dateResult.spans[0];
    if (recurrenceSpan && dateSpan) {
      // If recurrence span contains or significantly overlaps with date span, suppress date
      if (
        spanContainsOrOverlaps(recurrenceSpan, dateSpan) ||
        spansOverlap(recurrenceSpan, dateSpan)
      ) {
        suppressDate = true;
      }
    }
  }

  // Prepare extractions for conflict resolution
  const extractions: { priority: number; spans: Span[]; extractorName: string }[] = [
    { priority: tagExtractor.priority, spans: tagResult.spans, extractorName: tagExtractor.name },
    {
      priority: projectExtractor.priority,
      spans: projectResult.spans,
      extractorName: projectExtractor.name,
    },
    {
      priority: priorityExtractor.priority,
      spans: priorityResult.spans,
      extractorName: priorityExtractor.name,
    },
    {
      priority: recurrenceExtractor.priority,
      spans: recurrenceResult.spans,
      extractorName: recurrenceExtractor.name,
    },
  ];

  // Only add date spans if not suppressed by recurrence
  if (!suppressDate) {
    extractions.push({
      priority: dateExtractor.priority,
      spans: dateResult.spans,
      extractorName: dateExtractor.name,
    });
  }

  // Determine if we have a date context (date or recurrence) for time gating
  const hasDateContext =
    (!suppressDate && dateResult.data !== null) || recurrenceResult.data !== null;

  // Apply time gating: only include time spans if we have date context
  let finalDueTime: string | null = null;

  if (timeResult.data !== null) {
    if (hasDateContext) {
      // Time is allowed - include it
      // Check if dateResult already includes time (from combined parsing) and date is not suppressed
      if (!suppressDate && dateResult.data?.dueTime) {
        // Date parser already extracted time, use that
        finalDueTime = dateResult.data.dueTime;
        // Don't remove time span separately since date span includes it
      } else {
        // Use standalone time extraction
        finalDueTime = timeResult.data;
        extractions.push({
          priority: timeExtractor.priority,
          spans: timeResult.spans,
          extractorName: timeExtractor.name,
        });
      }
    } else {
      // Time without date - gate it (don't extract, add issue)
      const issue: ParseIssue = {
        code: 'time_without_date',
        message: 'Time expression found but no date or recurrence - time kept in title',
      };
      const firstSpan = timeResult.spans[0];
      if (firstSpan) {
        issue.span = firstSpan;
      }
      issues.push(issue);
    }
  } else if (!suppressDate && dateResult.data?.dueTime) {
    // Date parser extracted time
    finalDueTime = dateResult.data.dueTime;
  }

  // Resolve span conflicts
  const acceptedSpans = resolveSpanConflicts(extractions);

  // Remove accepted spans from text to produce title
  const title = removeSpansFromText(processedInput, acceptedSpans);

  return {
    title,
    tags: tagResult.data ?? [],
    project: projectResult.data,
    priority: priorityResult.data,
    dueDate: suppressDate ? null : (dateResult.data?.dueDate ?? null),
    dueTime: finalDueTime,
    recurrence: recurrenceResult.data,
    issues,
  };
}
