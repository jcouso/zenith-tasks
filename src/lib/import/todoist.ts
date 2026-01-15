// src/lib/import/todoist.ts

import type { TaskPriority, TaskStatus } from '@/types';

/**
 * Todoist format mapping utilities.
 *
 * Todoist's API uses specific conventions that differ from our internal model:
 * - Priority: Inverted scale (4 = urgent/p1, 1 = low/p4)
 * - Status: Binary checked field (1 = done, 0 = not done)
 * - Due dates: Nested object with date, datetime, and recurring fields
 *
 * This module isolates Todoist-specific logic for easier maintenance
 * as their export format evolves.
 */

// ============================================================================
// Todoist Type Definitions
// ============================================================================

/**
 * Todoist due date object structure.
 * Matches their API export format.
 */
export interface TodoistDue {
  /** Date in YYYY-MM-DD format */
  date: string;
  /** Full datetime in ISO format (optional) */
  datetime?: string | null;
  /** Human-readable recurring string (e.g., "every day") */
  string?: string;
  /** Timezone (e.g., "America/New_York") */
  timezone?: string | null;
  /** Whether the task recurs */
  is_recurring?: boolean;
}

/**
 * Todoist task structure from their export.
 * This matches their backup/API export format.
 */
export interface TodoistTask {
  /** Task ID (string or number depending on export method) */
  id?: string | number;
  /** Task content (title) */
  content: string;
  /** Task description */
  description?: string;
  /** Priority (4 = urgent, 1 = low) */
  priority?: number;
  /** Due date information */
  due?: TodoistDue | null;
  /** Labels/tags */
  labels?: string[];
  /** Project ID */
  project_id?: string | number;
  /** Project name (available in some export formats) */
  project_name?: string;
  /** Completion status (1 = done, 0 = not done) */
  checked?: number;
  /** Sort order */
  child_order?: number;
  /** Section ID */
  section_id?: string | number;
  /** Parent task ID for subtasks */
  parent_id?: string | number | null;
}

/**
 * Todoist export wrapper structure.
 * Different export methods use different field names.
 */
export interface TodoistExport {
  /** Tasks array (API export format) */
  items?: TodoistTask[];
  /** Alternative tasks array (backup export format) */
  tasks?: TodoistTask[];
}

// ============================================================================
// Mapping Utilities
// ============================================================================

/**
 * Maps Todoist priority to our internal priority.
 *
 * Todoist uses an inverted scale:
 * - 4 = urgent (displays as "Priority 1" in Todoist UI) → p1
 * - 3 = high (displays as "Priority 2" in Todoist UI) → p2
 * - 2 = medium (displays as "Priority 3" in Todoist UI) → p3
 * - 1 = low (displays as "Priority 4" in Todoist UI, or no priority) → p4
 *
 * @param priority - Todoist priority value (1-4)
 * @returns Internal priority value (p1-p4)
 */
export function mapTodoistPriority(priority: number | undefined): TaskPriority {
  switch (priority) {
    case 4:
      return 'p1';
    case 3:
      return 'p2';
    case 2:
      return 'p3';
    case 1:
    default:
      return 'p4';
  }
}

/**
 * Maps Todoist checked status to our internal status.
 *
 * @param checked - Todoist checked value (0 or 1)
 * @returns Internal status ('done' or 'inbox')
 */
export function mapTodoistStatus(checked: number | undefined): TaskStatus {
  return checked === 1 ? 'done' : 'inbox';
}

/**
 * Parsed due date result.
 */
export interface ParsedTodoistDue {
  /** ISO date string (YYYY-MM-DD) */
  dueDate: string | null;
  /** Time string (HH:mm) or null */
  dueTime: string | null;
  /** Whether the task is recurring */
  isRecurring: boolean;
  /** Original recurring string if present */
  recurringString?: string | undefined;
}

/**
 * Parses Todoist due object to our internal format.
 *
 * @param due - Todoist due object
 * @returns Parsed due date information
 */
export function parseTodoistDue(due: TodoistDue | null | undefined): ParsedTodoistDue {
  if (!due) {
    return {
      dueDate: null,
      dueTime: null,
      isRecurring: false,
    };
  }

  let dueDate: string | null = null;
  let dueTime: string | null = null;

  // If datetime is provided, extract both date and time
  if (due.datetime) {
    try {
      const dateObj = new Date(due.datetime);
      if (!isNaN(dateObj.getTime())) {
        // Extract date in YYYY-MM-DD format
        const datePart = dateObj.toISOString().split('T')[0];
        if (datePart) {
          dueDate = datePart;
        }
        // Extract time in HH:mm format (UTC)
        const hours = String(dateObj.getUTCHours()).padStart(2, '0');
        const minutes = String(dateObj.getUTCMinutes()).padStart(2, '0');
        dueTime = `${hours}:${minutes}`;
      }
    } catch {
      // Fall back to date-only parsing
    }
  }

  // If no datetime or parsing failed, use date field
  if (!dueDate && due.date) {
    // Validate it's in YYYY-MM-DD format
    if (/^\d{4}-\d{2}-\d{2}$/.test(due.date)) {
      dueDate = due.date;
    }
  }

  return {
    dueDate,
    dueTime,
    isRecurring: due.is_recurring ?? false,
    recurringString: due.string,
  };
}

/**
 * Normalizes a tag/label string.
 * - Trims whitespace
 * - Converts to lowercase
 * - Removes invalid characters (keeps only alphanumeric, hyphens, underscores)
 *
 * @param label - Raw label string
 * @returns Normalized tag or null if invalid
 */
export function normalizeLabel(label: string): string | null {
  const trimmed = label.trim().toLowerCase();
  // Remove characters that aren't alphanumeric, hyphen, or underscore
  const normalized = trimmed.replace(/[^a-z0-9_-]/g, '');
  // Must have at least one character and be max 30
  if (normalized.length === 0 || normalized.length > 30) {
    return null;
  }
  return normalized;
}

/**
 * Normalizes an array of labels/tags.
 * - Filters out invalid labels
 * - Deduplicates
 * - Limits to 10 tags
 *
 * @param labels - Array of raw label strings
 * @returns Normalized, deduplicated tags array
 */
export function normalizeLabels(labels: string[] | undefined): string[] {
  if (!labels || labels.length === 0) {
    return [];
  }

  const normalized = labels.map(normalizeLabel).filter((label): label is string => label !== null);

  // Deduplicate and limit to 10
  return [...new Set(normalized)].slice(0, 10);
}
