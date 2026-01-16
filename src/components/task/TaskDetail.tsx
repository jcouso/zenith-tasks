import { memo, useState, useCallback, useRef, useEffect, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { taskTitleSchema } from '../../schemas/task';
import { PriorityPicker } from './PriorityPicker';
import { TaskPriority as TaskPriorityBadge } from './TaskPriority';
import { TaskDescription } from './TaskDescription';
import { SubtaskSection } from './SubtaskSection';
import type { Task, TaskPriority } from '../../types/task';

export interface TaskDetailProps {
  /** The task to display. If null, returns null. */
  task: Task | null;
  /** Callback when task title is updated */
  onUpdateTitle: (taskId: string, title: string) => Promise<void>;
  /** Callback when task priority is updated */
  onUpdatePriority: (taskId: string, priority: TaskPriority) => Promise<void>;
  /** Callback when task description is updated */
  onUpdateDescription: (taskId: string, description: string) => Promise<void>;
  /** Callback when a subtask's completion status is toggled */
  onSubtaskToggle?: (taskId: string, subtaskId: string, completed: boolean) => void;
  /** Callback when detail panel should close */
  onClose: () => void;
  /** Callback to show error toast (optional, for error display) */
  onError?: (message: string) => void;
}

/**
 * TaskDetail displays and allows editing of a task's core properties.
 *
 * Features:
 * - Title display with inline editing
 * - Description with markdown support and inline editing
 * - Priority selector with dropdown
 * - Keyboard accessible (Escape to close/cancel edit)
 * - Scoped keyboard handling (Escape in edit mode cancels, otherwise closes)
 * - Validation with error display
 * - Optimistic updates with error handling
 *
 * Design decisions:
 * - Returns null when task is null (parent controls visibility)
 * - Uses local draft state for title editing
 * - Title display is a button for keyboard accessibility
 * - Edit state resets when task ID changes
 */
export const TaskDetail = memo(function TaskDetail({
  task,
  onUpdateTitle,
  onUpdatePriority,
  onUpdateDescription,
  onSubtaskToggle,
  onClose,
  onError,
}: TaskDetailProps) {
  // Edit state for title
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Refs for focus management
  const inputRef = useRef<HTMLInputElement>(null);
  const titleButtonRef = useRef<HTMLButtonElement>(null);
  const prevTaskIdRef = useRef<string | null>(null);

  // Reset edit state when task changes
  useEffect(() => {
    if (task && task.id !== prevTaskIdRef.current) {
      setIsEditing(false);
      setDraft('');
      setValidationError(null);
      setIsSaving(false);
      prevTaskIdRef.current = task.id;
    } else if (!task) {
      prevTaskIdRef.current = null;
    }
  }, [task?.id, task]);

  // Focus input when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // Enter edit mode
  const enterEditMode = useCallback(() => {
    if (!task) return;
    setDraft(task.title);
    setValidationError(null);
    setIsEditing(true);
  }, [task]);

  // Cancel edit and revert
  const cancelEdit = useCallback(() => {
    setIsEditing(false);
    setDraft('');
    setValidationError(null);
    // Return focus to title button
    titleButtonRef.current?.focus();
  }, []);

  // Commit edit with validation
  const commitEdit = useCallback(async () => {
    if (!task || isSaving) return;

    const result = taskTitleSchema.safeParse(draft);
    if (!result.success) {
      setValidationError(result.error.issues[0]?.message ?? 'Validation error');
      return; // Stay in edit mode
    }

    // If title hasn't changed, just exit edit mode
    if (result.data === task.title) {
      setIsEditing(false);
      setDraft('');
      setValidationError(null);
      return;
    }

    setIsSaving(true);
    try {
      await onUpdateTitle(task.id, result.data);
      setIsEditing(false);
      setDraft('');
      setValidationError(null);
    } catch {
      onError?.('Failed to save title');
      // Stay in edit mode with draft preserved
    } finally {
      setIsSaving(false);
    }
  }, [task, draft, isSaving, onUpdateTitle, onError]);

  // Handle title button click or Enter
  const handleTitleButtonClick = useCallback(() => {
    enterEditMode();
  }, [enterEditMode]);

  const handleTitleButtonKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        enterEditMode();
      }
    },
    [enterEditMode]
  );

  // Handle input key events
  const handleInputKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation(); // Prevent panel close
        cancelEdit();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        void commitEdit();
      }
    },
    [cancelEdit, commitEdit]
  );

  // Handle input blur (commit on blur with valid value)
  const handleInputBlur = useCallback(() => {
    // If saving is in progress, don't trigger another commit
    if (isSaving) return;

    const result = taskTitleSchema.safeParse(draft);
    if (result.success) {
      void commitEdit();
    } else {
      // Stay in edit mode with error
      setValidationError(result.error.issues[0]?.message ?? 'Validation error');
    }
  }, [draft, isSaving, commitEdit]);

  // Handle priority change
  const handlePriorityChange = useCallback(
    (priority: TaskPriority) => {
      if (!task) return;
      void (async () => {
        try {
          await onUpdatePriority(task.id, priority);
        } catch {
          onError?.('Failed to update priority');
        }
      })();
    },
    [task, onUpdatePriority, onError]
  );

  // Handle description change
  const handleDescriptionChange = useCallback(
    (description: string) => {
      if (!task) return;
      void (async () => {
        try {
          await onUpdateDescription(task.id, description);
        } catch {
          onError?.('Failed to update description');
        }
      })();
    },
    [task, onUpdateDescription, onError]
  );

  // Handle subtask toggle
  const handleSubtaskToggle = useCallback(
    (subtaskId: string, completed: boolean) => {
      if (!task) return;
      onSubtaskToggle?.(task.id, subtaskId, completed);
    },
    [task, onSubtaskToggle]
  );

  // Handle panel-level keyboard events
  const handlePanelKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      // Only close on Escape if not in edit mode
      if (event.key === 'Escape' && !isEditing) {
        event.preventDefault();
        onClose();
      }
    },
    [isEditing, onClose]
  );

  // Return null when no task
  if (!task) {
    return null;
  }

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Panel needs keyboard events for Escape handling
    <div
      className="flex flex-col h-full bg-surface-primary"
      onKeyDown={handlePanelKeyDown}
      role="region"
      aria-label="Task details"
    >
      {/* Header with close button */}
      <header className="flex justify-between items-center px-4 py-3 border-b border-surface-tertiary">
        <h2 className="sr-only">Task Details</h2>
        <div className="flex items-center gap-2">
          <TaskPriorityBadge priority={task.priority} showLabel />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close task details (Escape)"
          className={cn(
            'p-2 rounded-md',
            'text-content-muted hover:text-content-primary',
            'hover:bg-surface-secondary',
            'transition-colors duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'
          )}
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Title section */}
        <section aria-labelledby="title-heading">
          <h3 id="title-heading" className="text-xs font-medium text-content-muted uppercase mb-2">
            Title
          </h3>
          {isEditing ? (
            <div className="space-y-1">
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  // Clear error when user types
                  if (validationError) setValidationError(null);
                }}
                onKeyDown={handleInputKeyDown}
                onBlur={handleInputBlur}
                disabled={isSaving}
                aria-label="Task title"
                aria-invalid={!!validationError}
                aria-describedby={validationError ? 'title-error' : undefined}
                className={cn(
                  'w-full px-3 py-2 rounded-md',
                  'bg-surface-primary border',
                  'text-lg font-medium text-content-primary',
                  'placeholder:text-content-muted',
                  'transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  validationError
                    ? 'border-danger focus-visible:ring-danger'
                    : 'border-surface-tertiary'
                )}
              />
              {validationError && (
                <p id="title-error" className="text-sm text-danger" role="alert">
                  {validationError}
                </p>
              )}
            </div>
          ) : (
            <button
              ref={titleButtonRef}
              type="button"
              onClick={handleTitleButtonClick}
              onKeyDown={handleTitleButtonKeyDown}
              aria-label={`Edit task title: ${task.title}`}
              className={cn(
                'w-full text-left px-3 py-2 rounded-md',
                'text-lg font-medium text-content-primary',
                'hover:bg-surface-secondary',
                'transition-colors duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'
              )}
            >
              {task.title}
            </button>
          )}
        </section>

        {/* Description section */}
        <section aria-labelledby="description-heading">
          <h3
            id="description-heading"
            className="text-xs font-medium text-content-muted uppercase mb-2"
          >
            Description
          </h3>
          <TaskDescription
            key={task.id}
            taskId={task.id}
            description={task.description}
            onDescriptionChange={handleDescriptionChange}
            isEditable={true}
            placeholder="Add a description..."
          />
        </section>

        {/* Priority section */}
        <section aria-labelledby="priority-heading">
          <h3
            id="priority-heading"
            className="text-xs font-medium text-content-muted uppercase mb-2"
          >
            Priority
          </h3>
          <PriorityPicker value={task.priority} onChange={handlePriorityChange} />
        </section>

        {/* Subtasks section - only show if task has subtasks */}
        {task.subtasks.length > 0 && (
          <section aria-labelledby="subtasks-heading">
            <h3
              id="subtasks-heading"
              className="text-xs font-medium text-content-muted uppercase mb-2"
            >
              Subtasks ({task.subtasks.length})
            </h3>
            <SubtaskSection
              taskId={task.id}
              subtasks={task.subtasks}
              onSubtaskToggle={handleSubtaskToggle}
            />
          </section>
        )}
      </div>
    </div>
  );
});

TaskDetail.displayName = 'TaskDetail';
