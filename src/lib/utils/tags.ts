// src/lib/utils/tags.ts

import { TASK_CONSTRAINTS } from '@/types/constants';

/**
 * Tag validation regex: alphanumeric, hyphens, underscores only.
 * No spaces, no special characters.
 */
export const TAG_REGEX = /^[a-z0-9_-]+$/i;

/**
 * Maximum tag length (from TASK_CONSTRAINTS)
 */
export const MAX_TAG_LENGTH = TASK_CONSTRAINTS.TAG_MAX_LENGTH;

/**
 * Maximum number of tags per task (from TASK_CONSTRAINTS)
 */
export const MAX_TAGS_PER_TASK = TASK_CONSTRAINTS.MAX_TAGS_PER_TASK;

/**
 * Normalizes a tag string by trimming whitespace and converting to lowercase.
 *
 * @param input - Raw tag input
 * @returns Normalized tag string
 *
 * @example
 * normalizeTag("  Work  ") // "work"
 * normalizeTag("URGENT") // "urgent"
 */
export function normalizeTag(input: string): string {
  return input.trim().toLowerCase();
}

/**
 * Validation result for a tag.
 */
export interface TagValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates a tag string against the tag grammar.
 *
 * Valid tags:
 * - Are not empty after normalization
 * - Are at most MAX_TAG_LENGTH characters
 * - Contain only alphanumeric characters, hyphens, and underscores
 *
 * @param tag - Tag string to validate (can be pre-normalized or raw)
 * @returns Validation result with error message if invalid
 *
 * @example
 * validateTag("work") // { valid: true }
 * validateTag("") // { valid: false, error: "Tag cannot be empty" }
 * validateTag("a".repeat(31)) // { valid: false, error: "Max 30 characters" }
 * validateTag("invalid tag") // { valid: false, error: "Only letters, numbers, hyphens, underscores" }
 */
export function validateTag(tag: string): TagValidationResult {
  const normalized = normalizeTag(tag);

  if (!normalized) {
    return { valid: false, error: 'Tag cannot be empty' };
  }

  if (normalized.length > MAX_TAG_LENGTH) {
    return { valid: false, error: `Max ${String(MAX_TAG_LENGTH)} characters` };
  }

  if (!TAG_REGEX.test(normalized)) {
    return { valid: false, error: 'Only letters, numbers, hyphens, underscores' };
  }

  return { valid: true };
}

/**
 * Checks if a tag already exists in a list (case-insensitive).
 *
 * @param tag - Tag to check
 * @param existingTags - Array of existing tags
 * @returns True if the tag is a duplicate
 *
 * @example
 * isDuplicateTag("work", ["Work", "urgent"]) // true
 * isDuplicateTag("new", ["work", "urgent"]) // false
 */
export function isDuplicateTag(tag: string, existingTags: readonly string[]): boolean {
  const normalized = normalizeTag(tag);
  return existingTags.some((t) => normalizeTag(t) === normalized);
}

/**
 * Parses a pasted string into an array of valid tags.
 * Splits by comma, semicolon, or newline (not space to allow intentional spacing in paste).
 *
 * @param input - Pasted string containing multiple tags
 * @returns Array of valid, normalized tags (invalid tags filtered out)
 *
 * @example
 * parsePastedTags("work, urgent; bug") // ["work", "urgent", "bug"]
 * parsePastedTags("work\nurgent\nbug") // ["work", "urgent", "bug"]
 * parsePastedTags("valid, invalid tag, another") // ["valid", "another"]
 */
export function parsePastedTags(input: string): string[] {
  return input
    .split(/[,;\n]+/)
    .map(normalizeTag)
    .filter((t) => validateTag(t).valid);
}

/**
 * Filters suggestions based on a query, excluding already-selected tags.
 *
 * @param query - Search query
 * @param suggestions - Array of available tag suggestions
 * @param existingTags - Tags already selected (to exclude)
 * @param limit - Maximum number of suggestions to return (default: 10)
 * @returns Filtered and limited array of suggestions
 *
 * @example
 * filterSuggestions("wo", ["work", "workout", "urgent"], ["urgent"]) // ["work", "workout"]
 */
export function filterSuggestions(
  query: string,
  suggestions: readonly string[],
  existingTags: readonly string[],
  limit = 10
): string[] {
  const normalizedQuery = normalizeTag(query);

  return suggestions
    .filter((s) => !isDuplicateTag(s, existingTags))
    .filter((s) => s.toLowerCase().includes(normalizedQuery))
    .slice(0, limit);
}

/**
 * Checks if two tags are equal (case-insensitive comparison).
 *
 * @param a - First tag
 * @param b - Second tag
 * @returns True if tags are equal after normalization
 *
 * @example
 * tagsEqual("Work", "work") // true
 * tagsEqual("urgent", "URGENT") // true
 * tagsEqual("work", "home") // false
 */
export function tagsEqual(a: string, b: string): boolean {
  return normalizeTag(a) === normalizeTag(b);
}

/**
 * Deduplicates an array of tags, preserving the first occurrence of each unique tag.
 * Comparison is case-insensitive.
 *
 * @param tags - Array of tags (may contain duplicates)
 * @returns Deduplicated array preserving first occurrence
 *
 * @example
 * deduplicateTags(["Work", "work", "WORK"]) // ["Work"]
 * deduplicateTags(["work", "home", "Work"]) // ["work", "home"]
 */
export function deduplicateTags(tags: string[]): string[] {
  const seen = new Map<string, string>();
  return tags.filter((tag) => {
    const key = normalizeTag(tag);
    if (seen.has(key)) return false;
    seen.set(key, tag);
    return true;
  });
}

/**
 * Canonicalizes a tag for storage/comparison.
 * Trims whitespace, collapses internal whitespace, and enforces max length.
 * Preserves case for display.
 *
 * @param tag - Raw tag string
 * @returns Canonicalized tag string
 *
 * @example
 * canonicalizeTagForStorage("  My  Tag  ") // "My Tag"
 * canonicalizeTagForStorage("a".repeat(50)) // first 30 chars
 */
export function canonicalizeTagForStorage(tag: string): string {
  return tag.trim().replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH);
}
