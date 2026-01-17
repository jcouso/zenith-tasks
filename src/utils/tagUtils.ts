// src/utils/tagUtils.ts
import type { Task } from '@/types';

/**
 * Tag information with canonical key, display form, and task count.
 */
export interface TagInfo {
  /** Normalized tag key (lowercase, trimmed) */
  canonical: string;
  /** Display form (preserves original case from first occurrence) */
  display: string;
  /** Number of tasks with this tag */
  count: number;
}

/**
 * Grouped tasks by tag with canonical key and display label.
 */
export interface TagGroup {
  /** Normalized tag key (lowercase, trimmed) */
  canonical: string;
  /** Display form (preserves original case) */
  display: string;
  /** Task IDs in this group */
  taskIds: string[];
}

/**
 * Special key for tasks without tags.
 * Uses sentinel pattern to prevent collision with real tags.
 */
export const NO_TAGS_KEY = '__NO_TAGS__';

/**
 * Display label for untagged tasks group.
 */
export const NO_TAGS_DISPLAY = 'No Tags';

/**
 * Canonicalize a single tag for consistent comparison.
 * Trims whitespace and converts to lowercase.
 *
 * @param tag - Raw tag string
 * @returns Normalized tag string
 */
export function canonicalizeTag(tag: string): string {
  return tag.trim().toLowerCase();
}

/**
 * Normalize task tags: filter invalid values, trim whitespace, and deduplicate by canonical form.
 * Preserves original case for display while deduplicating by canonical form.
 *
 * @param tags - Raw tags array (may contain invalid values)
 * @returns Array of valid, trimmed tag strings (first occurrence wins for duplicates)
 */
export function normalizeTaskTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const tag of tags) {
    // Skip non-strings and empty/whitespace-only strings
    if (typeof tag !== 'string' || !tag.trim()) continue;

    const canonical = canonicalizeTag(tag);
    if (!seen.has(canonical)) {
      seen.add(canonical);
      result.push(tag.trim()); // Preserve original case but trim whitespace
    }
  }

  return result;
}

/**
 * Extract all unique tags from tasks, sorted alphabetically by canonical form.
 * Excludes archived tasks. Returns TagInfo objects with counts.
 *
 * @param tasks - Array of tasks
 * @returns Sorted array of TagInfo objects
 */
export function extractAllTags(tasks: Task[]): TagInfo[] {
  const tagMap = new Map<string, { display: string; count: number }>();

  for (const task of tasks) {
    if (task.status === 'archived') continue;

    const normalized = normalizeTaskTags(task.tags);
    for (const tag of normalized) {
      const canonical = canonicalizeTag(tag);
      const existing = tagMap.get(canonical);
      if (existing) {
        existing.count++;
      } else {
        tagMap.set(canonical, { display: tag, count: 1 });
      }
    }
  }

  return Array.from(tagMap.entries())
    .map(([canonical, info]) => ({
      canonical,
      display: info.display,
      count: info.count,
    }))
    .sort((a, b) => a.canonical.localeCompare(b.canonical));
}

/**
 * Group tasks by tag. Each task appears in every tag group it belongs to.
 * Tasks without tags are placed in a special NO_TAGS group.
 * Excludes archived tasks.
 *
 * @param tasks - Array of tasks
 * @returns Sorted array of TagGroup objects
 */
export function groupTasksByTag(tasks: Task[]): TagGroup[] {
  const groups = new Map<string, { display: string; taskIds: string[] }>();

  for (const task of tasks) {
    if (task.status === 'archived') continue;

    const normalized = normalizeTaskTags(task.tags);

    if (normalized.length === 0) {
      // Task has no tags - add to "No Tags" group
      const existing = groups.get(NO_TAGS_KEY);
      if (existing) {
        existing.taskIds.push(task.id);
      } else {
        groups.set(NO_TAGS_KEY, { display: NO_TAGS_DISPLAY, taskIds: [task.id] });
      }
    } else {
      // Task has tags - add to each tag's group
      for (const tag of normalized) {
        const canonical = canonicalizeTag(tag);
        const existing = groups.get(canonical);
        if (existing) {
          existing.taskIds.push(task.id);
        } else {
          groups.set(canonical, { display: tag, taskIds: [task.id] });
        }
      }
    }
  }

  // Convert to array and sort (NO_TAGS_KEY sorts last)
  return Array.from(groups.entries())
    .map(([canonical, data]) => ({
      canonical,
      display: data.display,
      taskIds: data.taskIds,
    }))
    .sort((a, b) => {
      // "No Tags" always comes last
      if (a.canonical === NO_TAGS_KEY) return 1;
      if (b.canonical === NO_TAGS_KEY) return -1;
      return a.canonical.localeCompare(b.canonical);
    });
}

/**
 * Filter tasks by intersection of selected tags (AND logic).
 * Returns only tasks that have ALL selected tags.
 * Excludes archived tasks.
 *
 * @param tasks - Array of tasks
 * @param selectedCanonicalTags - Array of canonical (lowercase) tag strings
 * @returns Filtered array of tasks sorted by order
 */
export function filterTasksByTagsIntersection(
  tasks: Task[],
  selectedCanonicalTags: string[]
): Task[] {
  if (selectedCanonicalTags.length === 0) return [];

  return tasks
    .filter((task) => {
      if (task.status === 'archived') return false;

      const taskCanonicalTags = normalizeTaskTags(task.tags).map(canonicalizeTag);
      return selectedCanonicalTags.every((tag) => taskCanonicalTags.includes(tag));
    })
    .sort((a, b) => a.order - b.order);
}

/**
 * Count tasks that have no tags.
 * Excludes archived tasks.
 *
 * @param tasks - Array of tasks
 * @returns Number of untagged tasks
 */
export function countUntaggedTasks(tasks: Task[]): number {
  return tasks.filter(
    (task) => task.status !== 'archived' && normalizeTaskTags(task.tags).length === 0
  ).length;
}

/**
 * Get tag counts as a map from canonical tag to count.
 * Excludes archived tasks.
 *
 * @param tasks - Array of tasks
 * @returns Map of canonical tag to task count
 */
export function getTagCounts(tasks: Task[]): Map<string, number> {
  const counts = new Map<string, number>();

  for (const task of tasks) {
    if (task.status === 'archived') continue;

    const normalized = normalizeTaskTags(task.tags);
    for (const tag of normalized) {
      const canonical = canonicalizeTag(tag);
      counts.set(canonical, (counts.get(canonical) ?? 0) + 1);
    }
  }

  return counts;
}
