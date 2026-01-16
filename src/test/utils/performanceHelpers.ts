// src/test/utils/performanceHelpers.ts
import type { Task, TaskPriority, TaskStatus } from '@/types';

/**
 * Generates an array of mock tasks for testing purposes.
 * Creates deterministic, realistic task data with unique IDs.
 *
 * @param count - Number of tasks to generate
 * @param overrides - Optional partial task properties to apply to all generated tasks
 * @returns Array of mock Task objects
 *
 * @example
 * ```ts
 * // Generate 100 tasks
 * const tasks = generateMockTasks(100);
 *
 * // Generate 50 tasks with specific status
 * const todayTasks = generateMockTasks(50, { status: 'today' });
 * ```
 */
export function generateMockTasks(count: number, overrides?: Partial<Task>): Task[] {
  const priorities: TaskPriority[] = ['p1', 'p2', 'p3', 'p4'];
  const statuses: TaskStatus[] = ['inbox', 'today', 'upcoming', 'someday', 'done'];
  const tags = ['work', 'personal', 'urgent', 'meeting', 'review', 'bug', 'feature'];
  const projects = ['Project Alpha', 'Project Beta', 'Project Gamma', null];

  const now = new Date();
  const baseTime = now.getTime();

  return Array.from({ length: count }, (_, index) => {
    const createdAt = new Date(baseTime - index * 60000).toISOString(); // 1 minute apart
    const status = statuses[index % statuses.length]!;
    const isCompleted = status === 'done';

    const task: Task = {
      id: `task-${index.toString().padStart(6, '0')}`,
      title: `Task ${String(index + 1)}: ${getTaskTitle(index)}`,
      description: index % 3 === 0 ? `Description for task ${String(index + 1)}` : null,
      status,
      priority: priorities[index % priorities.length]!,
      dueDate:
        index % 2 === 0
          ? (getFutureDate(index % 14)
              .toISOString()
              .split('T')[0] ?? null)
          : null,
      dueTime: index % 4 === 0 ? `${(9 + (index % 8)).toString().padStart(2, '0')}:00` : null,
      tags: index % 5 === 0 ? [tags[index % tags.length]!, tags[(index + 1) % tags.length]!] : [],
      project: projects[index % projects.length] ?? null,
      recurrence: null,
      subtasks: [],
      notes: [],
      createdAt,
      updatedAt: createdAt,
      completedAt: isCompleted ? createdAt : null,
      order: index,
      ...overrides,
    };

    return task;
  });
}

/**
 * Generates a single mock task with optional overrides.
 *
 * @param overrides - Partial task properties to override defaults
 * @returns A single mock Task object
 */
export function generateMockTask(overrides?: Partial<Task>): Task {
  const now = new Date().toISOString();
  return {
    id: `task-${Math.random().toString(36).substring(2, 11)}`,
    title: 'Test Task',
    description: null,
    status: 'inbox',
    priority: 'p3',
    dueDate: null,
    dueTime: null,
    tags: [],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: now,
    updatedAt: now,
    completedAt: null,
    order: 0,
    ...overrides,
  };
}

/**
 * Counts the number of rendered row elements in a virtualized list container.
 * Useful for verifying that virtualization is working correctly.
 *
 * @param container - The DOM container element to search within
 * @param selector - CSS selector for row elements (default: '[role="option"]')
 * @returns Number of rendered row elements
 */
export function countRenderedRows(
  container: Element | Document,
  selector = '[role="option"]'
): number {
  return container.querySelectorAll(selector).length;
}

/**
 * Extracts the IDs of visible/rendered tasks from a virtualized list.
 *
 * @param container - The DOM container element to search within
 * @returns Array of task IDs found in the DOM
 */
export function getVisibleTaskIds(container: Element | Document): string[] {
  const rows = container.querySelectorAll('[role="option"]');
  return Array.from(rows)
    .map((row) => {
      const id = row.getAttribute('id');
      // Extract task ID from "task-option-{id}" format
      if (id?.startsWith('task-option-')) {
        return id.replace('task-option-', '');
      }
      // Fallback for "task-{id}" format
      if (id?.startsWith('task-')) {
        return id.replace('task-', '');
      }
      return null;
    })
    .filter((id): id is string => id !== null);
}

/**
 * Gets the element for a specific task by ID.
 *
 * @param container - The DOM container element to search within
 * @param taskId - The task ID to find
 * @returns The DOM element for the task, or null if not found
 */
export function getTaskElement(container: Element | Document, taskId: string): Element | null {
  return (
    container.querySelector(`#task-option-${CSS.escape(taskId)}`) ??
    container.querySelector(`#task-${CSS.escape(taskId)}`)
  );
}

/**
 * Verifies that a task element has the correct ARIA attributes.
 *
 * @param element - The task DOM element to check
 * @param expected - Expected attribute values
 * @returns Object with boolean flags for each checked attribute
 */
export function verifyTaskAriaAttributes(
  element: Element,
  expected: {
    isSelected?: boolean;
    posinset?: number;
    setsize?: number;
  }
): {
  hasCorrectRole: boolean;
  hasCorrectSelected: boolean;
  hasCorrectPosinset: boolean;
  hasCorrectSetsize: boolean;
} {
  return {
    hasCorrectRole: element.getAttribute('role') === 'option',
    hasCorrectSelected:
      expected.isSelected === undefined ||
      element.getAttribute('aria-selected') === String(expected.isSelected),
    hasCorrectPosinset:
      expected.posinset === undefined ||
      element.getAttribute('aria-posinset') === String(expected.posinset),
    hasCorrectSetsize:
      expected.setsize === undefined ||
      element.getAttribute('aria-setsize') === String(expected.setsize),
  };
}

// Helper functions

function getTaskTitle(index: number): string {
  const titles = [
    'Review quarterly report',
    'Update documentation',
    'Fix login bug',
    'Prepare presentation',
    'Team meeting notes',
    'Code review for PR',
    'Deploy to staging',
    'Write unit tests',
    'Customer feedback analysis',
    'Security audit',
    'Performance optimization',
    'Database migration',
    'API integration',
    'UI/UX improvements',
    'Bug triage',
  ];
  return titles[index % titles.length]!;
}

function getFutureDate(daysAhead: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date;
}
