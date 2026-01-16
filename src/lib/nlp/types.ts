// src/lib/nlp/types.ts
// Type definitions for NLP tokenizer and extractors

import type { TaskPriority } from '@/types';

/**
 * Re-export TaskPriority as Priority for convenience within NLP module
 */
export type Priority = TaskPriority;

/**
 * Represents a position span in the original input string
 * All indices are UTF-16 code unit offsets (standard JS string indices)
 */
export interface Span {
  /** Start position (inclusive) */
  start: number;
  /** End position (exclusive) - follows standard JS substring convention */
  end: number;
  /** Original text at this span position */
  raw: string;
}

/**
 * Token types produced by the tokenizer
 * - text: Plain text content (includes whitespace)
 * - tag: A #tag pattern
 * - project: An @project pattern
 * - priority: A priority marker (p1-p4, !, !!, or keywords)
 */
export type TokenType = 'text' | 'tag' | 'project' | 'priority';

/**
 * A token produced by the tokenizer
 */
export interface Token {
  /** The type of this token */
  type: TokenType;
  /**
   * The extracted value:
   * - For tags: the tag name without #
   * - For projects: the project name without @
   * - For priority: the matched marker (lowercase for keywords, original for p1-p4)
   * - For text: the original text content
   */
  value: string;
  /** Position in the original input */
  span: Span;
}

/**
 * Result of extracting a specific entity type
 */
export interface ExtractionResult<T> {
  /** The extracted value(s) */
  value: T;
  /** All spans that were matched (in original input coordinates) */
  spans: Span[];
}

/**
 * Complete result of parsing natural language input
 */
export interface ParsedInput {
  /**
   * The cleaned text with all extracted entities removed
   * Whitespace is normalized (multiple spaces collapsed, trimmed)
   */
  text: string;
  /**
   * Extracted tags (without # prefix)
   * Deduplicated case-insensitively, preserving first occurrence's case
   */
  tags: string[];
  /**
   * Extracted project (without @ prefix), or null if none
   * Only the first project is extracted if multiple are present
   */
  project: string | null;
  /**
   * Extracted priority, or null if none
   * Resolved according to precedence rules if multiple markers present
   */
  priority: Priority | null;
  /**
   * Full token stream for UI highlighting purposes
   * Contains all tokens including text segments
   */
  tokens: Token[];
}
