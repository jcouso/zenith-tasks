// src/lib/nlp/patterns.ts
// Shared pattern definitions for NLP tokenizer and extractors
// This is the single source of truth for all pattern matching rules

import type { TaskPriority } from '@/types';

/**
 * Boundary patterns for token matching
 * Used to ensure tokens are properly delimited
 */

// Valid characters preceding a tag or project (start of string or whitespace)
export const VALID_PRECEDING_PATTERN = /(?:^|\s)/;

// Valid characters following a tag (end of string, whitespace, or punctuation including dot)
export const VALID_FOLLOWING_TAG_PATTERN = /(?:$|\s|[.,;:!?)\]])/;

// Valid characters following a project (end of string, whitespace, or punctuation EXCLUDING dot)
// Excluding dot prevents matching emails like user@domain.com
export const VALID_FOLLOWING_PROJECT_PATTERN = /(?:$|\s|[,;:!?)\]])/;

/**
 * Character classes for tag and project names
 * Supports alphanumeric, hyphens, and underscores
 */
export const TAG_CHAR_CLASS = '[a-zA-Z0-9_-]';
export const PROJECT_CHAR_CLASS = '[a-zA-Z0-9_-]';

/**
 * Full patterns for matching tags and projects
 * These require at least one character after the marker
 */
export const TAG_PATTERN = new RegExp(`#(${TAG_CHAR_CLASS}+)`);
export const PROJECT_PATTERN = new RegExp(`@(${PROJECT_CHAR_CLASS}+)`);

/**
 * Priority mappings - maps input strings to TaskPriority values
 * Used by both tokenizer and extractors
 */
export const PRIORITY_MAP: Record<string, TaskPriority> = {
  // Explicit priority markers (highest precedence)
  p1: 'p1',
  p2: 'p2',
  p3: 'p3',
  p4: 'p4',
  // Bang markers
  '!!': 'p1',
  '!': 'p1',
  // Keyword markers (lowest precedence)
  urgent: 'p1',
  critical: 'p1',
  high: 'p2',
  important: 'p2',
  medium: 'p3',
  low: 'p4',
};

/**
 * Priority precedence order (lower index = higher precedence)
 * Used to resolve conflicts when multiple priority markers are present
 *
 * Resolution rules:
 * 1. Explicit pN markers always win over bangs and keywords
 * 2. Bangs win over keywords
 * 3. Among same category, leftmost wins
 */
export const PRIORITY_PRECEDENCE: string[] = [
  // Explicit markers (category 1 - highest)
  'p1',
  'p2',
  'p3',
  'p4',
  // Bang markers (category 2)
  '!!',
  '!',
  // Keywords (category 3 - lowest)
  'urgent',
  'critical',
  'high',
  'important',
  'medium',
  'low',
];

/**
 * Get the precedence category for a priority marker
 * Lower number = higher precedence
 */
export function getPriorityCategory(marker: string): number {
  if (['p1', 'p2', 'p3', 'p4'].includes(marker.toLowerCase())) return 1;
  if (['!!', '!'].includes(marker)) return 2;
  return 3; // keywords
}

/**
 * Pattern for detecting URLs (to avoid false positive tag/project matches)
 */
export const URL_PATTERN = /(?:https?:\/\/|www\.)/i;

/**
 * Pattern for detecting email-like structures
 */
export const EMAIL_LIKE_PATTERN = /@[a-zA-Z0-9_-]+\.[a-zA-Z]/;
