// src/lib/utils/searchIndex.ts

import type { Task } from '@/types';
import { normalizeText } from './search';

/**
 * Pre-normalized task fields for efficient search.
 * Cached to avoid re-processing on each search.
 */
export interface NormalizedTask {
  titleNorm: string;
  descNorm: string;
  notesNorm: string[];
}

/**
 * Cache for normalized task fields.
 * Keyed by task ID for O(1) lookup.
 */
const indexCache = new Map<string, NormalizedTask>();

/**
 * Gets or creates a normalized index entry for a task.
 * Uses caching to avoid re-normalizing unchanged tasks.
 *
 * @param task - The task to get/create index for
 * @returns Normalized task fields
 */
export function getOrCreateIndex(task: Task): NormalizedTask {
  const cached = indexCache.get(task.id);

  // Check if we have a valid cached entry
  // Note: We use updatedAt to detect changes, but for simplicity
  // we just rebuild on each call if not in cache
  if (cached) {
    return cached;
  }

  // Create new normalized entry
  const normalized: NormalizedTask = {
    titleNorm: normalizeText(task.title),
    descNorm: normalizeText(task.description),
    notesNorm: task.notes.map((note) => normalizeText(note.content)),
  };

  indexCache.set(task.id, normalized);
  return normalized;
}

/**
 * Invalidates a cached index entry for a task.
 * Call this when a task is updated or deleted.
 *
 * @param taskId - The task ID to invalidate
 */
export function invalidateIndex(taskId: string): void {
  indexCache.delete(taskId);
}

/**
 * Clears the entire search index cache.
 * Call this on major state changes like logout or data reset.
 */
export function clearIndex(): void {
  indexCache.clear();
}

/**
 * Gets the current cache size for debugging/testing.
 *
 * @returns Number of cached entries
 */
export function getIndexCacheSize(): number {
  return indexCache.size;
}
