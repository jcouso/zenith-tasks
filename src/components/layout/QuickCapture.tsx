// src/components/layout/QuickCapture.tsx

import {
  useState,
  useCallback,
  useRef,
  useEffect,
  type KeyboardEvent,
  type FormEvent,
} from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { parseNaturalLanguage } from '@/lib/nlp';
import { useTaskStore } from '@/stores/taskStore';
import { useViewStore } from '@/stores/viewStore';
import { useUIStore } from '@/stores/uiStore';
import type { TaskPriority, TaskStatus } from '@/types/task';

export interface QuickCaptureProps {
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Priority mapping from NLP priority to TaskPriority type.
 */
const PRIORITY_MAP: Record<string, TaskPriority> = {
  p1: 'p1',
  p2: 'p2',
  p3: 'p3',
  p4: 'p4',
};

/**
 * QuickCapture component for rapidly creating new tasks.
 *
 * Features:
 * - Single-line input with natural language parsing
 * - Supports: tags (#tag), project (@project), priority (p1-p4), dates, recurrence
 * - Creates task on Enter, clears input on success
 * - Registers input element for global keyboard shortcut (N key)
 * - Uses current view's status as default status for new tasks
 *
 * Natural language examples:
 * - "Buy milk tomorrow #groceries p1"
 * - "Weekly report every friday @work"
 * - "Call mom tomorrow at 3pm"
 */
export function QuickCapture({
  className,
  'data-testid': testId = 'quick-capture',
}: QuickCaptureProps) {
  const [value, setValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Store actions
  const createTask = useTaskStore((state) => state.createTask);
  const currentView = useViewStore((state) => state.currentView);
  const setFocusRef = useUIStore((state) => state.setFocusRef);
  const setJustCreatedTaskId = useUIStore((state) => state.setJustCreatedTaskId);

  // Register input ref for global keyboard shortcut
  useEffect(() => {
    setFocusRef('newTaskInput', inputRef.current);
    return () => {
      setFocusRef('newTaskInput', null);
    };
  }, [setFocusRef]);

  /**
   * Get the default status for new tasks based on current view.
   * Maps view types to appropriate task statuses.
   */
  const getDefaultStatus = useCallback((): TaskStatus => {
    switch (currentView) {
      case 'today':
        return 'today';
      case 'someday':
        return 'someday';
      case 'upcoming':
        return 'upcoming';
      default:
        return 'inbox';
    }
  }, [currentView]);

  /**
   * Handle form submission - create task from input.
   */
  const handleSubmit = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();

      const trimmedValue = value.trim();
      if (!trimmedValue || isSubmitting) return;

      setIsSubmitting(true);

      try {
        // Parse natural language input
        const parsed = parseNaturalLanguage(trimmedValue);

        // Don't create task if title is empty after parsing
        if (!parsed.title.trim()) {
          setIsSubmitting(false);
          return;
        }

        // Determine priority from parsed value or default to p4
        let priority: TaskPriority = 'p4';
        if (parsed.priority) {
          const mappedPriority = PRIORITY_MAP[parsed.priority];
          if (mappedPriority) {
            priority = mappedPriority;
          }
        }

        // Create task with parsed data
        const task = await createTask({
          title: parsed.title.trim(),
          status: getDefaultStatus(),
          priority,
          tags: parsed.tags,
          project: parsed.project,
          dueDate: parsed.dueDate,
          dueTime: parsed.dueTime,
          recurrence: parsed.recurrence,
        });

        // Trigger enter animation
        setJustCreatedTaskId(task.id);
        setTimeout(() => setJustCreatedTaskId(null), 500);

        // Clear input on success
        setValue('');
      } catch (error) {
        console.error('Failed to create task:', error);
        // Keep input value so user can retry
      } finally {
        setIsSubmitting(false);
      }
    },
    [value, isSubmitting, createTask, getDefaultStatus, setJustCreatedTaskId]
  );

  /**
   * Handle keyboard events - submit on Enter.
   */
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        void handleSubmit();
      }
      // Allow Escape to blur the input
      if (e.key === 'Escape') {
        inputRef.current?.blur();
      }
    },
    [handleSubmit]
  );

  // Form submit handler that wraps the async handleSubmit
  const onFormSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      void handleSubmit();
    },
    [handleSubmit]
  );

  return (
    <form
      onSubmit={onFormSubmit}
      className={cn('flex items-center gap-3 px-4 py-3', className)}
      data-testid={testId}
    >
      {/* Add icon */}
      <div className="flex-shrink-0 text-text-tertiary">
        <Icon icon={Plus} size="md" />
      </div>

      {/* Input */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Add a task... (try: tomorrow #tag @project p1)"
        disabled={isSubmitting}
        aria-label="Quick add task"
        data-testid="quick-capture-input"
        className={cn(
          'flex-1 min-w-0',
          'bg-transparent border-none outline-none',
          'text-text-primary placeholder:text-text-tertiary',
          'text-base',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'focus:outline-none'
        )}
      />

      {/* Keyboard hint */}
      <div className="flex-shrink-0 hidden sm:flex items-center gap-1 text-xs text-text-tertiary">
        <kbd className="px-1.5 py-0.5 bg-surface-secondary rounded border border-border text-[10px]">
          N
        </kbd>
        <span>to focus</span>
      </div>
    </form>
  );
}

QuickCapture.displayName = 'QuickCapture';
