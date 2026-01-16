// src/components/task/TaskGroup.tsx
import { useState, useCallback, useMemo, useId, memo } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui';
import { TaskItem } from './TaskItem';
import type { Task } from '@/types';

// ============================================================================
// Types
// ============================================================================

/**
 * Data structure for a group of tasks.
 * The count is derived from tasks.length, not stored separately.
 */
export interface TaskGroupData {
  /** Unique group identifier (e.g., date string, project name) */
  id: string;
  /** Display label for the group header */
  label: string;
  /** Tasks in this group */
  tasks: Task[];
}

/**
 * Row types for flat list model (virtualization-compatible).
 * The flat model enables seamless integration with virtual scrolling.
 */
export type GroupRow =
  | { type: 'header'; groupId: string; label: string; taskCount: number; isCollapsed: boolean }
  | { type: 'task'; task: Task; groupId: string };

export interface TaskGroupProps {
  /** Array of task groups to display */
  groups: TaskGroupData[];
  /** Controlled mode: array of collapsed group IDs */
  collapsedGroupIds?: string[];
  /** Callback when a group's collapse state should toggle (controlled mode) */
  onToggleCollapse?: (groupId: string) => void;
  /** Uncontrolled mode: initial collapse state for all groups */
  defaultCollapsed?: boolean;
  /** Message shown when groups array is empty */
  emptyMessage?: string;
  /** Message shown when a group has no tasks */
  emptyGroupMessage?: string;
  /** Currently selected task ID */
  selectedTaskId?: string | null;
  /** Callback when a task is selected */
  onSelectTask?: (taskId: string) => void;
  /** Callback when a task's completion status is toggled */
  onToggleComplete?: (taskId: string, completed: boolean) => void;
  /** Callback when a task row is clicked */
  onTaskClick?: (taskId: string) => void;
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

// ============================================================================
// Utilities
// ============================================================================

/**
 * Converts groups and collapse state into a flat array of rows.
 * This flat model enables seamless virtualization integration.
 *
 * @param groups - Array of task groups
 * @param collapsedIds - Array of group IDs that are collapsed
 * @returns Flat array of header and task rows
 */
export function buildFlatRows(groups: TaskGroupData[], collapsedIds: string[]): GroupRow[] {
  const collapsedSet = new Set(collapsedIds);
  const rows: GroupRow[] = [];

  for (const group of groups) {
    const isCollapsed = collapsedSet.has(group.id);

    rows.push({
      type: 'header',
      groupId: group.id,
      label: group.label,
      taskCount: group.tasks.length, // Derived, not stored
      isCollapsed,
    });

    if (!isCollapsed) {
      for (const task of group.tasks) {
        rows.push({ type: 'task', task, groupId: group.id });
      }
    }
  }

  return rows;
}

// ============================================================================
// Internal Components
// ============================================================================

interface GroupHeaderProps {
  groupId: string;
  label: string;
  taskCount: number;
  isCollapsed: boolean;
  onToggle: () => void;
  contentId: string;
  'data-testid'?: string;
}

/**
 * GroupHeader renders an accessible collapsible header for a task group.
 * Uses a button element for native keyboard support (Enter/Space).
 */
const GroupHeader = memo(function GroupHeader({
  label,
  taskCount,
  isCollapsed,
  onToggle,
  contentId,
  'data-testid': testId,
}: GroupHeaderProps) {
  return (
    <div className="sticky top-0 z-10 bg-surface dark:bg-surface-elevated">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!isCollapsed}
        aria-controls={contentId}
        data-testid={testId}
        className={cn(
          'flex w-full items-center gap-2 px-3 py-2 text-left',
          'text-sm font-semibold text-content dark:text-content',
          'hover:bg-surface-secondary dark:hover:bg-surface-secondary',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset'
        )}
      >
        <Icon
          icon={ChevronRight}
          size="sm"
          className={cn(
            'text-content-muted transition-transform duration-150',
            'motion-reduce:transition-none',
            !isCollapsed && 'rotate-90'
          )}
        />
        <span className="flex-1 truncate">{label}</span>
        <span
          className="text-xs text-content-muted tabular-nums"
          data-testid={testId ? `${testId}-count` : undefined}
        >
          {taskCount}
        </span>
      </button>
    </div>
  );
});

GroupHeader.displayName = 'GroupHeader';

// ============================================================================
// Main Component
// ============================================================================

/**
 * TaskGroup displays tasks organized into collapsible groups.
 *
 * This is a **presentational component** - it receives pre-grouped data and
 * does NOT perform grouping logic. Grouping/sorting is the responsibility
 * of view-layer selectors/utilities.
 *
 * Features:
 * - Collapsible group headers with chevron indicator
 * - Supports both controlled and uncontrolled collapse state
 * - Flat row model for virtualization compatibility
 * - Accessible: button headers with aria-expanded and aria-controls
 * - Empty state handling for no groups and empty groups
 *
 * Controlled vs Uncontrolled:
 * - Controlled: Provide `collapsedGroupIds` and `onToggleCollapse`
 * - Uncontrolled: Use `defaultCollapsed` to set initial state
 *
 * @example
 * ```tsx
 * // Uncontrolled (internal state)
 * <TaskGroup
 *   groups={groups}
 *   defaultCollapsed={false}
 *   onSelectTask={handleSelect}
 * />
 *
 * // Controlled (external state)
 * <TaskGroup
 *   groups={groups}
 *   collapsedGroupIds={collapsed}
 *   onToggleCollapse={handleToggle}
 * />
 * ```
 */
export function TaskGroup({
  groups,
  collapsedGroupIds,
  onToggleCollapse,
  defaultCollapsed = false,
  emptyMessage = 'No items',
  emptyGroupMessage = 'No tasks in this group',
  selectedTaskId,
  onSelectTask,
  onToggleComplete,
  onTaskClick,
  className,
  'data-testid': testId = 'task-group',
}: TaskGroupProps) {
  // Generate stable IDs for ARIA
  const baseId = useId();

  // Controlled vs uncontrolled collapse state
  const isControlled = collapsedGroupIds !== undefined;

  const [internalCollapsed, setInternalCollapsed] = useState<string[]>(() =>
    defaultCollapsed ? groups.map((g) => g.id) : []
  );

  const effectiveCollapsed = isControlled ? collapsedGroupIds : internalCollapsed;

  const handleToggle = useCallback(
    (groupId: string) => {
      if (isControlled) {
        onToggleCollapse?.(groupId);
      } else {
        setInternalCollapsed((prev) =>
          prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
        );
      }
    },
    [isControlled, onToggleCollapse]
  );

  // Build flat rows for rendering
  const rows = useMemo(
    () => buildFlatRows(groups, effectiveCollapsed),
    [groups, effectiveCollapsed]
  );

  // Create a map of groupId -> group for quick lookup
  const groupMap = useMemo(() => {
    const map = new Map<string, TaskGroupData>();
    for (const group of groups) {
      map.set(group.id, group);
    }
    return map;
  }, [groups]);

  // Handler for task toggle complete
  const handleToggleComplete = useCallback(
    (taskId: string, completed: boolean) => {
      onToggleComplete?.(taskId, completed);
    },
    [onToggleComplete]
  );

  // Handler for task click
  const handleTaskClick = useCallback(
    (taskId: string) => {
      onSelectTask?.(taskId);
      onTaskClick?.(taskId);
    },
    [onSelectTask, onTaskClick]
  );

  // Empty state when no groups
  if (groups.length === 0) {
    return (
      <div
        className={cn('p-4 text-center text-content-muted', className)}
        data-testid={`${testId}-empty`}
      >
        {emptyMessage}
      </div>
    );
  }

  // Track task index across all groups for unique IDs
  let globalTaskIndex = 0;

  return (
    <div role="list" className={cn('divide-y divide-border', className)} data-testid={testId}>
      {rows.map((row) => {
        if (row.type === 'header') {
          const contentId = `${baseId}-content-${row.groupId}`;
          const group = groupMap.get(row.groupId);
          const hasNoTasks = group?.tasks.length === 0;

          return (
            <div
              key={`header-${row.groupId}`}
              role="listitem"
              data-testid={`${testId}-group-${row.groupId}`}
            >
              <GroupHeader
                groupId={row.groupId}
                label={row.label}
                taskCount={row.taskCount}
                isCollapsed={row.isCollapsed}
                onToggle={() => handleToggle(row.groupId)}
                contentId={contentId}
                data-testid={`${testId}-header-${row.groupId}`}
              />
              {!row.isCollapsed && hasNoTasks && (
                <div
                  id={contentId}
                  className="px-4 py-3 text-sm text-content-muted"
                  data-testid={`${testId}-empty-group-${row.groupId}`}
                >
                  {emptyGroupMessage}
                </div>
              )}
            </div>
          );
        } else {
          // Task row
          const taskIndex = globalTaskIndex++;
          const isSelected = selectedTaskId === row.task.id;

          return (
            <div key={row.task.id} role="listitem" data-testid={`${testId}-task-${row.task.id}`}>
              <TaskItem
                task={row.task}
                isSelected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                id={`${baseId}-task-${String(taskIndex)}`}
                onToggleComplete={handleToggleComplete}
                onClick={handleTaskClick}
              />
            </div>
          );
        }
      })}
    </div>
  );
}

TaskGroup.displayName = 'TaskGroup';
